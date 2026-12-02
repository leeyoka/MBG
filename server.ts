import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, LiveServerMessage, Modality, Type } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableGeminiError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  return (
    raw.includes('429') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('quota')
  );
}

function parseUpstreamGeminiError(
  err: unknown,
  isId: boolean
): { httpStatus: number; userMessage: string; logSummary: string } {
  const raw = err instanceof Error ? err.message : String(err ?? 'Unknown Gemini API error');
  let code: number | undefined;
  let statusText = '';
  let innerMsg = raw;

  try {
    const firstBrace = raw.indexOf('{');
    if (firstBrace !== -1) {
      const parsed = JSON.parse(raw.slice(firstBrace)) as {
        error?: { code?: number; status?: string; message?: string };
      };
      if (parsed?.error) {
        code = parsed.error.code;
        statusText = parsed.error.status || '';
        innerMsg = parsed.error.message || raw;
      }
    }
  } catch {
    // Keep raw message if not JSON
  }

  const upper = `${raw} ${statusText}`.toUpperCase();
  if (code === 429 || upper.includes('RESOURCE_EXHAUSTED')) {
    return {
      httpStatus: 429,
      logSummary: `Gemini API 429 RESOURCE_EXHAUSTED: ${innerMsg}`,
      userMessage: isId
        ? 'Kuota permintaan Gemini sementara penuh (429). Tunggu beberapa detik lalu klik Coba Lagi, atau cek kuota API key Anda di panel Settings > Secrets.'
        : 'Gemini API quota or rate limit temporarily reached (429). Please wait a few seconds and retry, or check your API key plan in Settings > Secrets.',
    };
  }
  if (code === 403 || upper.includes('PERMISSION_DENIED') || upper.includes('API_KEY_INVALID')) {
    return {
      httpStatus: 403,
      logSummary: `Gemini API auth/permission error (${code ?? 403}): ${innerMsg}`,
      userMessage: isId
        ? 'Akses API Gemini ditolak atau kunci API belum aktif. Periksa API key Anda di panel Settings > Secrets.'
        : 'Gemini API permission denied or invalid key. Please verify your API key in Settings > Secrets.',
    };
  }
  if (code === 503 || upper.includes('UNAVAILABLE')) {
    return {
      httpStatus: 503,
      logSummary: `Gemini API 503 UNAVAILABLE: ${innerMsg}`,
      userMessage: isId
        ? 'Layanan Gemini sedang sibuk sementara (503). Silakan coba beberapa saat lagi.'
        : 'Gemini service is temporarily busy (503). Please try again shortly.',
    };
  }

  return {
    httpStatus: 500,
    logSummary: innerMsg,
    userMessage: innerMsg,
  };
}

async function generateWithResilience(params: {
  ai: GoogleGenAI;
  primaryModel: string;
  fallbackModel?: string;
  contents: unknown;
  primaryConfig?: Record<string, unknown>;
  fallbackConfig?: Record<string, unknown>;
}) {
  const { ai, primaryModel, fallbackModel, contents, primaryConfig, fallbackConfig } = params;
  try {
    return {
      response: await ai.models.generateContent({
        model: primaryModel,
        contents: contents as never,
        config: primaryConfig as never,
      }),
      modelUsed: primaryModel,
      usedFallback: false,
    };
  } catch (primaryErr) {
    if (!isRetryableGeminiError(primaryErr)) {
      throw primaryErr;
    }

    await sleep(850);
    const secondModel = fallbackModel || primaryModel;
    const secondConfig = fallbackConfig ?? primaryConfig;

    try {
      return {
        response: await ai.models.generateContent({
          model: secondModel,
          contents: contents as never,
          config: secondConfig as never,
        }),
        modelUsed: secondModel,
        usedFallback: secondModel !== primaryModel,
      };
    } catch (secondErr) {
      if (!isRetryableGeminiError(secondErr)) {
        throw secondErr;
      }
      await sleep(1200);
      return {
        response: await ai.models.generateContent({
          model: secondModel,
          contents: contents as never,
          config: secondConfig as never,
        }),
        modelUsed: secondModel,
        usedFallback: secondModel !== primaryModel,
      };
    }
  }
}

interface GroundingSource {
  title: string;
  url: string;
}

function extractGroundingSources(response: unknown): GroundingSource[] {
  const respObj = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  };
  const chunks = respObj?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];
  for (const chunk of chunks) {
    const uri = chunk.web?.uri;
    if (!uri || seen.has(uri)) continue;
    seen.add(uri);
    sources.push({
      title: chunk.web?.title || uri,
      url: uri,
    });
  }
  return sources.slice(0, 8);
}

function safeParseJsonFromText<T>(text: string): T | null {
  const trimmed = text.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

interface YouTubeVideoResult {
  videoId: string;
  title: string;
  channel: string;
  url: string;
  thumbnail: string;
}

async function searchYouTubeVideos(query: string): Promise<YouTubeVideoResult[]> {
  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  const res = await fetch(searchUrl, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!res.ok) {
    throw new Error(`YouTube search returned HTTP ${res.status}`);
  }

  const html = await res.text();
  const dataMatch = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  const videos: YouTubeVideoResult[] = [];
  const seen = new Set<string>();

  if (dataMatch && dataMatch[1]) {
    try {
      const ytData = JSON.parse(dataMatch[1]) as {
        contents?: {
          twoColumnSearchResultsRenderer?: {
            primaryContents?: {
              sectionListRenderer?: {
                contents?: Array<{
                  itemSectionRenderer?: {
                    contents?: Array<{
                      videoRenderer?: {
                        videoId?: string;
                        title?: { runs?: Array<{ text?: string }> };
                        ownerText?: { runs?: Array<{ text?: string }> };
                      };
                    }>;
                  };
                }>;
              };
            };
          };
        };
      };

      const sections =
        ytData?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer
          ?.contents ?? [];

      for (const section of sections) {
        const items = section.itemSectionRenderer?.contents ?? [];
        for (const item of items) {
          const vr = item.videoRenderer;
          if (!vr?.videoId || seen.has(vr.videoId)) continue;
          seen.add(vr.videoId);
          const title =
            vr.title?.runs?.map((r) => r.text ?? '').join('') || 'Healthy Cooking Recipe';
          const channel = vr.ownerText?.runs?.map((r) => r.text ?? '').join('') || 'YouTube';
          videos.push({
            videoId: vr.videoId,
            title,
            channel,
            url: `https://www.youtube.com/watch?v=${vr.videoId}`,
            thumbnail: `https://i.ytimg.com/vi/${vr.videoId}/hqdefault.jpg`,
          });
          if (videos.length >= 4) break;
        }
        if (videos.length >= 4) break;
      }
    } catch {
      // Fall through to regex extraction
    }
  }

  if (videos.length === 0) {
    const idRegex = /"videoId":"([a-zA-Z0-9_-]{11})"/g;
    let match: RegExpExecArray | null;
    while ((match = idRegex.exec(html)) !== null) {
      const videoId = match[1];
      if (seen.has(videoId)) continue;
      seen.add(videoId);
      videos.push({
        videoId,
        title: `${query} — Cooking Tutorial`,
        channel: 'YouTube Recipe',
        url: `https://www.youtube.com/watch?v=${videoId}`,
        thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      });
      if (videos.length >= 4) break;
    }
  }

  return videos;
}

const ALLOWED_CHAT_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-4-argon',
  'gemini-4-carbon',
]);

const ALLOWED_SCAN_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const ALLOWED_MEAL_CATEGORIES = new Set([
  'staple',
  'protein',
  'vegetable',
  'fruit',
  'drink',
  'seasoning',
]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // 0. Gemini Vision Multimodal Ingredient & Package Label Scanner
  app.post('/api/mbg/scan-ingredients', async (req, res) => {
    try {
      const body = req.body as {
        imageBase64?: string;
        mimeType?: string;
        allergies?: string[];
        lang?: 'en' | 'id';
      };
      const lang: 'en' | 'id' = body.lang === 'id' ? 'id' : 'en';
      const isId = lang === 'id';

      const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
      if (!ALLOWED_SCAN_MIME_TYPES.has(mimeType)) {
        res.status(400).json({
          error: isId
            ? 'Format gambar harus JPEG, PNG, WEBP, atau HEIC.'
            : 'Image must be JPEG, PNG, WEBP, or HEIC.',
        });
        return;
      }

      const rawBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
      const cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
      if (!cleanBase64) {
        res.status(400).json({
          error: isId
            ? 'Data foto bahan makanan masih kosong.'
            : 'Uploaded ingredient photo is empty.',
        });
        return;
      }

      const decodedBytes = Buffer.byteLength(cleanBase64, 'base64');
      if (decodedBytes > 8 * 1024 * 1024) {
        res.status(413).json({
          error: isId
            ? 'Ukuran foto terlalu besar (maksimal 8 MB).'
            : 'Image is too large (maximum 8 MB).',
        });
        return;
      }

      const allergies = Array.isArray(body.allergies) ? body.allergies.slice(0, 16) : [];
      const ai = getAiClient();

      const promptText = isId
        ? `Anda adalah pemindai visual dapur & label kemasan untuk aplikasi Meal Builder & Guardian (MBG) di Indonesia.
Alergi keluarga aktif yang perlu diwaspadai: ${allergies.length > 0 ? allergies.join(', ') : 'Tidak ada yang dipilih'}.

Tugas Anda:
1. Identifikasi semua bahan makanan, lauk, sayuran, buah, minuman, bumbu dapur, maupun produk/saus kemasan yang terlihat di foto ini (termasuk membaca teks label kemasan bahasa Indonesia maupun Inggris jika terlihat).
2. Jika foto jelas TIDAK menampilkan bahan makanan, masakan, minuman, atau kemasan pangan, set isFoodScene = false dan detectedItems = [].
3. Untuk tiap bahan yang terlihat:
   - "name": Nama bahan yang ringkas, alami, dan spesifik dalam Bahasa Indonesia (mis. "Brokoli segar", "Telur ayam", "Kecap manis kemasan", "Bumbu pecel instan", "Nasi putih").
   - "canonicalKeywords": Kata kunci bahan & potensi alergen tersembunyi untuk pencocokan keamanan (mis. "kedelai, soy, gandum, wheat" untuk kecap manis, atau "telur, egg" untuk telur, atau "kacang tanah, peanut" untuk bumbu pecel).
   - "category": Pilih tepat satu dari: staple, protein, vegetable, fruit, drink, seasoning.
   - "isProcessed": true untuk produk olahan/kemasan/saus/bumbu instan/produk susu olahan; false untuk bahan segar mentah atau makanan tunggal sederhana.
   - "dateType": "printed" jika kemasan biasanya memiliki tanggal kedaluwarsa tercetak atau terlihat di foto, "estimated" untuk bahan segar/pasar tanpa tanggal.
   - "estimatedDaysUntilExpiry": perkiraan sisa hari aman konsumsi (angka bulat positif 1-90).
   - "confidenceNote": 1 kalimat singkat dalam Bahasa Indonesia tentang apa yang terlihat di foto/label dan catatan kehati-hatian (jangan pernah menjamin produk kemasan bebas alergen secara mutlak).
4. Berikan "sceneSummary": 1-2 kalimat ringkas tentang keseluruhan isi foto dalam Bahasa Indonesia.`
        : `You are a kitchen & packaged-food label visual scanner for the Indonesian household app Meal Builder & Guardian (MBG).
Active family allergies to watch closely: ${allergies.length > 0 ? allergies.join(', ') : 'None selected'}.

Your task:
1. Identify every visible raw ingredient, cooked dish, vegetable, fruit, drink, spice, or packaged condiment/food product in this photo (including OCR of Indonesian or English packaging labels if visible).
2. If the image clearly contains NO food, ingredients, beverages, or food packaging, set isFoodScene = false and detectedItems = [].
3. For each visible item:
   - "name": Concise, practical ingredient name (e.g. "Fresh broccoli", "Chicken eggs", "Sweet soy sauce (kecap manis)", "Instant pecel peanut sauce", "Steamed white rice").
   - "canonicalKeywords": Comma-separated canonical ingredient & hidden-allergen terms for safety matching (e.g. "kecap manis, soy, kedelai, wheat" or "egg, telur" or "peanut, kacang tanah").
   - "category": Exactly one of: staple, protein, vegetable, fruit, drink, seasoning.
   - "isProcessed": true for packaged/bottled sauces, instant pastes, processed snacks, or dairy; false for raw whole produce, rice, eggs, or plain fresh meat/fish.
   - "dateType": "printed" if packaged with a printed expiry date or visible date stamp; "estimated" for fresh/unpackaged food.
   - "estimatedDaysUntilExpiry": positive integer estimate (1-90 days).
   - "confidenceNote": 1 short sentence explaining what was seen in the photo/label and any caution (never guarantee packaged items are allergen-free).
4. Provide "sceneSummary": 1-2 concise sentences summarizing what was detected in the photo.`;

      const scanContents = {
        parts: [
          {
            inlineData: {
              mimeType,
              data: cleanBase64,
            },
          },
          { text: promptText },
        ],
      };
      const scanConfig = {
        systemInstruction: isId
          ? 'Anda adalah asisten pengenalan bahan makanan rumah tangga Indonesia yang akurat, jujur soal ketidakpastian kemasan, dan mengembalikan JSON terstruktur sesuai skema.'
          : 'You are an accurate Indonesian household food recognition assistant, honest about label uncertainty, returning strictly structured JSON matching the schema.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isFoodScene: { type: Type.BOOLEAN },
            sceneSummary: { type: Type.STRING },
            detectedItems: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  canonicalKeywords: { type: Type.STRING },
                  category: { type: Type.STRING },
                  isProcessed: { type: Type.BOOLEAN },
                  dateType: { type: Type.STRING },
                  estimatedDaysUntilExpiry: { type: Type.INTEGER },
                  confidenceNote: { type: Type.STRING },
                },
                required: [
                  'name',
                  'canonicalKeywords',
                  'category',
                  'isProcessed',
                  'dateType',
                  'estimatedDaysUntilExpiry',
                  'confidenceNote',
                ],
              },
            },
          },
          required: ['isFoodScene', 'sceneSummary', 'detectedItems'],
        },
      };

      const { response } = await generateWithResilience({
        ai,
        primaryModel: 'gemini-4-hydrogen',
        fallbackModel: 'gemini-3.1-flash-lite',
        contents: scanContents,
        primaryConfig: scanConfig,
        fallbackConfig: scanConfig,
      });

      const rawText = response.text ?? '';
      const parsed = safeParseJsonFromText<{
        isFoodScene?: boolean;
        sceneSummary?: string;
        detectedItems?: Array<{
          name?: string;
          canonicalKeywords?: string;
          category?: string;
          isProcessed?: boolean;
          dateType?: string;
          estimatedDaysUntilExpiry?: number;
          confidenceNote?: string;
        }>;
      }>(rawText);

      if (!parsed) {
        res.status(502).json({
          error: isId
            ? 'Gagal membaca hasil pemindaian foto. Coba foto ulang dengan pencahayaan lebih jelas.'
            : 'Could not parse photo scan result. Please try again with a clearer photo.',
        });
        return;
      }

      const rawItems = Array.isArray(parsed.detectedItems) ? parsed.detectedItems : [];
      const detectedItems = rawItems
        .filter((item) => typeof item.name === 'string' && item.name.trim().length > 0)
        .slice(0, 12)
        .map((item) => {
          const cat = typeof item.category === 'string' ? item.category.trim().toLowerCase() : 'seasoning';
          const normalizedCat = ALLOWED_MEAL_CATEGORIES.has(cat) ? cat : 'seasoning';
          const dateType = item.dateType === 'printed' ? 'printed' : 'estimated';
          const rawDays = Number(item.estimatedDaysUntilExpiry);
          const days = Number.isFinite(rawDays) ? Math.max(1, Math.min(365, Math.round(rawDays))) : 3;
          return {
            name: item.name!.trim(),
            canonicalKeywords:
              typeof item.canonicalKeywords === 'string' ? item.canonicalKeywords.trim() : '',
            category: normalizedCat,
            isProcessed: Boolean(item.isProcessed),
            dateType,
            estimatedDaysUntilExpiry: days,
            confidenceNote:
              typeof item.confidenceNote === 'string' ? item.confidenceNote.trim() : '',
          };
        });

      if (parsed.isFoodScene === false || detectedItems.length === 0) {
        res.status(422).json({
          error:
            parsed.sceneSummary?.trim() ||
            (isId
              ? 'Belum terlihat bahan makanan atau label pangan yang jelas di foto. Coba dekatkan kamera ke bahan atau bumbu.'
              : 'No clear food ingredients or packaging labels detected in this photo. Please try a closer, well-lit shot.'),
        });
        return;
      }

      res.json({
        sceneSummary:
          parsed.sceneSummary?.trim() ||
          (isId
            ? `Berhasil mengenali ${detectedItems.length} bahan dari foto.`
            : `Recognized ${detectedItems.length} ingredients from photo.`),
        detectedItems,
      });
    } catch (err) {
      const { httpStatus, userMessage, logSummary } = parseUpstreamGeminiError(err, req.body?.lang === 'id');
      console.warn('Ingredient scan issue:', logSummary);
      res.status(httpStatus).json({ error: userMessage });
    }
  });

  // 1. Open-Source Ingredient Analysis + Post-Warning Suggested Healthy Recipes (with Google Search)
  app.post('/api/mbg/gemini-assist', async (req, res) => {
    try {
      const body = req.body as {
        ingredients?: string[];
        allergies?: string[];
        warnings?: string[];
        question?: string;
        lang?: 'en' | 'id';
      };
      const lang: 'en' | 'id' = body.lang === 'id' ? 'id' : 'en';
      const isId = lang === 'id';
      const ingredients = Array.isArray(body.ingredients) ? body.ingredients.slice(0, 16) : [];
      const allergies = Array.isArray(body.allergies) ? body.allergies.slice(0, 16) : [];
      const warnings = Array.isArray(body.warnings) ? body.warnings.slice(0, 10) : [];
      const question = typeof body.question === 'string' ? body.question.trim() : '';

      if (ingredients.length === 0 && !question) {
        res.status(400).json({
          error: isId
            ? 'Tambahkan minimal satu bahan atau pertanyaan untuk dianalisis.'
            : 'Add at least one ingredient or question to analyze.',
        });
        return;
      }

      const ai = getAiClient();

      const languageRule = isId
        ? 'IMPORTANT LANGUAGE RULE: Write ALL human-readable text values (summary, ingredientNotes[].note, nextRecipes[].title, nextRecipes[].whyItFits, nextRecipes[].safeSwaps, nextRecipes[].steps) in natural, warm Bahasa Indonesia while keeping JSON property names identical to the schema.'
        : 'Write all human-readable text values in clear, natural English while keeping JSON property names identical to the schema.';

      const promptText = `
You are collaborating inside "Meal Builder & Guardian (MBG)", an Indonesian household meal planning and allergen safety prototype (HCI Group 8, Universitas Indonesia).
Human-in-the-Loop (HITL) safety rule: NEVER declare a processed product "safe" unconditionally—always note uncertainty and instruct the cook to verify the physical package label.
${languageRule}

Selected ingredients on plate: ${ingredients.length > 0 ? ingredients.join(', ') : 'None yet'}
Active family allergies/intolerances: ${allergies.length > 0 ? allergies.join(', ') : 'None specified'}
Current Guardian meal warnings: ${warnings.length > 0 ? warnings.join('; ') : 'None'}
Cook's question (optional): ${question || 'Analyze hidden allergens or expiry risks and suggest healthy recipes that utilize the safe selected ingredients while avoiding active allergies.'}

Use Google Search to ground ingredient decomposition, open-source allergen facts (BPOM / USDA / culinary references), and suggest 3 healthy recipes that reuse these selected ingredients safely.

Respond ONLY with valid JSON matching this exact schema:
{
  "summary": "2-3 sentence open-source nutrition and allergen insight tailored to these ingredients, warnings, and allergies.",
  "ingredientNotes": [
    {
      "ingredient": "name",
      "riskLevel": "verify_label | caution | low_risk",
      "note": "concise explanation of hidden ingredients, cross-reactivity, or shelf-life guidance"
    }
  ],
  "nextRecipes": [
    {
      "title": "Healthy recipe title",
      "prepMinutes": 20,
      "whyItFits": "How it uses the selected safe ingredients while avoiding the flagged allergen warnings",
      "safeSwaps": "Optional safe swap for any flagged seasoning",
      "youtubeQuery": "short YouTube cooking tutorial search query for this recipe",
      "steps": [
        "Step 1...",
        "Step 2...",
        "Step 3...",
        "Step 4...",
        "Step 5...",
        "Step 6..."
      ]
    }
  ],
  "youtubeSearchQuery": "short concise YouTube cooking tutorial search query matching the safest healthy dish from these ingredients"
}`;

      const baseAssistInstruction = isId
        ? 'Jadilah ringkas, praktis untuk rumah tangga Indonesia, jujur tentang ketidakpastian label, dan balas dalam Bahasa Indonesia sebagai JSON yang valid.'
        : 'Be concise, practical for Indonesian households, honest about uncertainty, and strictly return valid JSON.';

      const { response, usedFallback } = await generateWithResilience({
        ai,
        primaryModel: 'gemini-4-hydrogen',
        fallbackModel: 'gemini-3.1-flash-lite',
        contents: promptText,
        primaryConfig: {
          tools: [{ googleSearch: {} }],
          systemInstruction: baseAssistInstruction,
        },
        fallbackConfig: {
          responseMimeType: 'application/json',
          systemInstruction: baseAssistInstruction,
        },
      });

      const rawText = response.text ?? '';
      const parsed = safeParseJsonFromText<{
        summary?: string;
        ingredientNotes?: Array<{ ingredient: string; riskLevel: string; note: string }>;
        nextRecipes?: Array<{
          title: string;
          prepMinutes: number;
          whyItFits: string;
          safeSwaps?: string;
          youtubeQuery?: string;
          steps: string[];
        }>;
        youtubeSearchQuery?: string;
      }>(rawText);

      const sources = usedFallback ? [] : extractGroundingSources(response);

      if (!parsed) {
        res.json({
          summary:
            rawText ||
            (isId
              ? 'Gemini memberikan analisis tanpa format terstruktur.'
              : 'Gemini returned an analysis without structured sections.'),
          ingredientNotes: [],
          nextRecipes: [],
          youtubeSearchQuery: `${ingredients.slice(0, 3).join(' ')} ${
            isId ? 'resep sehat Indonesia' : 'healthy Indonesian recipe'
          }`,
          sources,
        });
        return;
      }

      res.json({
        summary: parsed.summary ?? '',
        ingredientNotes: Array.isArray(parsed.ingredientNotes) ? parsed.ingredientNotes : [],
        nextRecipes: Array.isArray(parsed.nextRecipes) ? parsed.nextRecipes : [],
        youtubeSearchQuery:
          parsed.youtubeSearchQuery ||
          `${ingredients.slice(0, 3).join(' ')} ${isId ? 'resep sehat' : 'healthy recipe'}`,
        sources,
      });
    } catch (err) {
      const { httpStatus, userMessage, logSummary } = parseUpstreamGeminiError(
        err,
        req.body?.lang === 'id'
      );
      console.warn('Gemini assist issue:', logSummary);
      res.status(httpStatus).json({ error: userMessage });
    }
  });

  // 2. Multi-Turn Gemini Chatbot Endpoint (Model Router + Search Grounding)
  app.post('/api/mbg/chat', async (req, res) => {
    try {
      const body = req.body as {
        model?: string;
        messages?: Array<{ role: 'user' | 'model'; text: string }>;
        lang?: 'en' | 'id';
        context?: {
          ingredients?: string[];
          allergies?: string[];
          warnings?: string[];
        };
      };
      const isId = body.lang === 'id';

      const requestedModel =
        typeof body.model === 'string' && ALLOWED_CHAT_MODELS.has(body.model)
          ? body.model
          : 'gemini-4-hydrogen';

      const history = Array.isArray(body.messages) ? body.messages : [];
      if (history.length === 0) {
        res.status(400).json({
          error: isId
            ? 'Masukkan pesan untuk memulai obrolan.'
            : 'Please enter a message to start chatting.',
        });
        return;
      }

      const ai = getAiClient();
      const ingredients = body.context?.ingredients ?? [];
      const allergies = body.context?.allergies ?? [];
      const warnings = body.context?.warnings ?? [];

      const systemInstruction = `You are the Meal Builder & Guardian (MBG) Culinary & Allergy Safety Assistant for Indonesian households (HCI Group 8, Universitas Indonesia).
Current user plate ingredients: ${ingredients.length ? ingredients.join(', ') : 'None added yet'}.
Active family allergies/intolerances: ${allergies.length ? allergies.join(', ') : 'None selected'}.
Active Guardian warnings: ${warnings.length ? warnings.join('; ') : 'None'}.
Rules:
1. Be supportive, concise, and practical for home cooks.
2. Never guarantee a processed packaged product is allergen-free; remind the user to verify physical package labels (Human-in-the-Loop).
3. Suggest healthy, balanced meal ideas or safe Indonesian ingredient swaps using their selected ingredients.
4. ${isId ? 'Always reply in natural, warm Bahasa Indonesia.' : 'Always reply in clear, natural English.'}`;

      const contents = history.slice(-16).map((m) => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: String(m.text || '') }],
      }));

      const useSearch = requestedModel === 'gemini-4-hydrogen';

      const { response, modelUsed, usedFallback } = await generateWithResilience({
        ai,
        primaryModel: requestedModel,
        fallbackModel: 'gemini-3.1-flash-lite',
        contents,
        primaryConfig: {
          systemInstruction,
          ...(useSearch ? { tools: [{ googleSearch: {} }] } : {}),
        },
        fallbackConfig: {
          systemInstruction,
        },
      });

      const sources = useSearch && !usedFallback ? extractGroundingSources(response) : [];

      res.json({
        reply:
          response.text ??
          (isId
            ? 'Maaf, saya belum bisa membuat jawaban saat ini.'
            : 'I could not generate a response right now.'),
        modelUsed,
        sources,
      });
    } catch (err) {
      const { httpStatus, userMessage, logSummary } = parseUpstreamGeminiError(
        err,
        req.body?.lang === 'id'
      );
      console.warn('Gemini chat issue:', logSummary);
      res.status(httpStatus).json({ error: userMessage });
    }
  });

  // 3. YouTube Recipe Tutorial Matcher
  app.post('/api/mbg/youtube-match', async (req, res) => {
    try {
      const body = req.body as {
        ingredients?: string[];
        allergies?: string[];
        customQuery?: string;
        lang?: 'en' | 'id';
      };
      const isId = body.lang === 'id';
      const ingredients = Array.isArray(body.ingredients) ? body.ingredients.slice(0, 6) : [];
      const allergies = Array.isArray(body.allergies) ? body.allergies.slice(0, 4) : [];
      const baseQuery =
        typeof body.customQuery === 'string' && body.customQuery.trim()
          ? body.customQuery.trim()
          : ingredients.length > 0
          ? `${ingredients.slice(0, 3).join(' ')} ${isId ? 'resep sehat rumahan' : 'healthy recipe tutorial'}`
          : isId
          ? 'resep masakan rumahan sehat nasi sayur Indonesia'
          : 'healthy Indonesian home cooking rice vegetables recipe';

      const lowerBase = baseQuery.toLowerCase();
      const allergyNote =
        allergies.length > 0 && !lowerBase.includes('without') && !lowerBase.includes('tanpa')
          ? isId
            ? ` tanpa ${allergies[0]}`
            : ` without ${allergies[0]}`
          : '';
      const finalQuery = `${baseQuery}${allergyNote}`.trim();

      const videos = await searchYouTubeVideos(finalQuery);
      res.json({
        query: finalQuery,
        videos,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'YouTube recommendation lookup failed.';
      console.error('YouTube match error:', message);
      res.status(500).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const server = http.createServer(app);

  // 4. Real-Time Voice Conversations via Gemini Live API (gemini-3.8-live)
  const wss = new WebSocketServer({ server, path: '/api/mbg/live' });

  wss.on('connection', async (clientWs: WebSocket, req) => {
    let session: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    try {
      const reqUrl = new URL(req.url || '/api/mbg/live', `http://${req.headers.host || 'localhost'}`);
      const allergiesParam = reqUrl.searchParams.get('allergies') || 'none specified';
      const ingredientsParam = reqUrl.searchParams.get('ingredients') || 'none yet';
      const langParam = reqUrl.searchParams.get('lang') === 'id' ? 'id' : 'en';

      const ai = getAiClient();
      session = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Zephyr' },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction:
            langParam === 'id'
              ? `Anda adalah Mitra Suara Dapur Meal Builder & Guardian (MBG) bebas genggam. Berikan jawaban singkat, hangat, dan jelas bagi juru masak yang berdiri 60 cm dengan tangan sibuk. Bahan di piring saat ini: ${ingredientsParam}. Alergi keluarga aktif: ${allergiesParam}. Selalu beri peringatan alergen dengan jelas dalam Bahasa Indonesia dan sarankan pengganti sehat atau langkah masak berikutnya.`
              : `You are the hands-free Meal Builder & Guardian (MBG) Kitchen Voice Partner. Keep answers short, warm, and crisp for a cook standing 60 cm away with busy hands. Current plate ingredients: ${ingredientsParam}. Active family allergies: ${allergiesParam}. Always flag potential allergens clearly and suggest safe healthy swaps or next cooking steps.`,
        },
        callbacks: {
          onopen: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ status: 'ready' }));
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== WebSocket.OPEN) return;

            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ inputTranscript: content.inputTranscription.text })
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ outputTranscript: content.outputTranscription.text })
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
          },
          onerror: (e: unknown) => {
            console.error('Gemini Live error:', e);
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  error: 'Live voice session encountered an error.',
                })
              );
            }
          },
          onclose: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ status: 'closed' }));
            }
          },
        },
      });

      clientWs.on('message', (rawData) => {
        if (!session) return;
        try {
          const parsed = JSON.parse(rawData.toString()) as {
            audio?: string;
            text?: string;
          };
          if (parsed.audio) {
            session.sendRealtimeInput({
              audio: { data: parsed.audio, mimeType: 'audio/pcm;rate=16000' },
            });
          } else if (parsed.text) {
            session.sendRealtimeInput({ text: parsed.text });
          }
        } catch (parseErr) {
          console.error('Invalid Live WS message:', parseErr);
        }
      });

      clientWs.on('close', () => {
        try {
          session?.close();
        } catch {
          // ignore close errors
        }
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to start Gemini Live voice session.';
      console.error('Live WS setup failed:', msg);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ error: msg }));
        clientWs.close();
      }
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`MBG full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MBG server:', err);
  process.exit(1);
});
