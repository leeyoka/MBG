import {
  ApiRequestLike,
  ApiResponseLike,
  extractGroundingSources,
  generateWithResilience,
  getAiClient,
  getJsonBody,
  handleCorsAndMethod,
  parseUpstreamGeminiError,
} from '../_lib/mbgCore.js';

const ALLOWED_CHAT_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-4-argon',
  'gemini-4-carbon',
]);

export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  if (!handleCorsAndMethod(req, res, 'POST')) return;

  const body = getJsonBody<{
    model?: string;
    messages?: Array<{ role: 'user' | 'model'; text: string }>;
    lang?: 'en' | 'id';
    context?: {
      ingredients?: string[];
      allergies?: string[];
      warnings?: string[];
    };
  }>(req);
  const isId = body.lang === 'id';

  try {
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

    res.status(200).json({
      reply:
        response.text ??
        (isId
          ? 'Maaf, saya belum bisa membuat jawaban saat ini.'
          : 'I could not generate a response right now.'),
      modelUsed,
      sources,
    });
  } catch (err) {
    const { httpStatus, userMessage, logSummary } = parseUpstreamGeminiError(err, isId);
    console.warn('Gemini chat issue:', logSummary);
    res.status(httpStatus).json({ error: userMessage });
  }
}
