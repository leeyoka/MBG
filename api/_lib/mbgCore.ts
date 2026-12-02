import { GoogleGenAI } from '@google/genai';

export interface ApiRequestLike {
  method?: string;
  body?: unknown;
}

export interface ApiResponseLike {
  status: (code: number) => ApiResponseLike;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

export function getJsonBody<T = Record<string, unknown>>(req: ApiRequestLike): T {
  if (!req.body) return {} as T;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as T;
    } catch {
      return {} as T;
    }
  }
  return req.body as T;
}

export function handleCorsAndMethod(
  req: ApiRequestLike,
  res: ApiResponseLike,
  allowedMethod = 'POST'
): boolean {
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return false;
  }
  if (req.method !== allowedMethod) {
    res.setHeader('Allow', allowedMethod);
    res.status(405).json({ error: `Method ${req.method ?? 'UNKNOWN'} Not Allowed` });
    return false;
  }
  return true;
}

export function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment variables.');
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

export function parseUpstreamGeminiError(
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
        ? 'Kuota permintaan Gemini sementara penuh (429). Tunggu beberapa detik lalu klik Coba Lagi, atau cek kuota GEMINI_API_KEY Anda.'
        : 'Gemini API quota or rate limit temporarily reached (429). Please wait a few seconds and retry, or check your GEMINI_API_KEY plan.',
    };
  }
  if (code === 403 || upper.includes('PERMISSION_DENIED') || upper.includes('API_KEY_INVALID')) {
    return {
      httpStatus: 403,
      logSummary: `Gemini API auth/permission error (${code ?? 403}): ${innerMsg}`,
      userMessage: isId
        ? 'Akses API Gemini ditolak atau GEMINI_API_KEY belum valid. Periksa Environment Variables di dashboard Vercel Anda.'
        : 'Gemini API permission denied or invalid key. Please verify GEMINI_API_KEY in your Vercel Environment Variables.',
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

export async function generateWithResilience(params: {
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

export interface GroundingSource {
  title: string;
  url: string;
}

export function extractGroundingSources(response: unknown): GroundingSource[] {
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

export function safeParseJsonFromText<T>(text: string): T | null {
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

export interface YouTubeVideoResult {
  videoId: string;
  title: string;
  channel: string;
  url: string;
  thumbnail: string;
}

export async function searchYouTubeVideos(query: string): Promise<YouTubeVideoResult[]> {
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
