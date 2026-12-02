import { Type } from '@google/genai';
import {
  ApiRequestLike,
  ApiResponseLike,
  generateWithResilience,
  getAiClient,
  getJsonBody,
  handleCorsAndMethod,
  parseUpstreamGeminiError,
  safeParseJsonFromText,
} from '../_lib/mbgCore.js';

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

export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  if (!handleCorsAndMethod(req, res, 'POST')) return;

  const body = getJsonBody<{
    imageBase64?: string;
    mimeType?: string;
    allergies?: string[];
    lang?: 'en' | 'id';
  }>(req);
  const lang: 'en' | 'id' = body.lang === 'id' ? 'id' : 'en';
  const isId = lang === 'id';

  try {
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
    if (decodedBytes > 4.2 * 1024 * 1024) {
      res.status(413).json({
        error: isId
          ? 'Ukuran foto terlalu besar (maksimal 4 MB).'
          : 'Image is too large (maximum 4 MB).',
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

    res.status(200).json({
      sceneSummary:
        parsed.sceneSummary?.trim() ||
        (isId
          ? `Berhasil mengenali ${detectedItems.length} bahan dari foto.`
          : `Recognized ${detectedItems.length} ingredients from photo.`),
      detectedItems,
    });
  } catch (err) {
    const { httpStatus, userMessage, logSummary } = parseUpstreamGeminiError(err, isId);
    console.warn('Ingredient scan issue:', logSummary);
    res.status(httpStatus).json({ error: userMessage });
  }
}
