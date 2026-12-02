import {
  ApiRequestLike,
  ApiResponseLike,
  extractGroundingSources,
  generateWithResilience,
  getAiClient,
  getJsonBody,
  handleCorsAndMethod,
  parseUpstreamGeminiError,
  safeParseJsonFromText,
} from '../_lib/mbgCore.js';

export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  if (!handleCorsAndMethod(req, res, 'POST')) return;

  const body = getJsonBody<{
    ingredients?: string[];
    allergies?: string[];
    warnings?: string[];
    question?: string;
    lang?: 'en' | 'id';
  }>(req);
  const lang: 'en' | 'id' = body.lang === 'id' ? 'id' : 'en';
  const isId = lang === 'id';

  try {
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
      res.status(200).json({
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

    res.status(200).json({
      summary: parsed.summary ?? '',
      ingredientNotes: Array.isArray(parsed.ingredientNotes) ? parsed.ingredientNotes : [],
      nextRecipes: Array.isArray(parsed.nextRecipes) ? parsed.nextRecipes : [],
      youtubeSearchQuery:
        parsed.youtubeSearchQuery ||
        `${ingredients.slice(0, 3).join(' ')} ${isId ? 'resep sehat' : 'healthy recipe'}`,
      sources,
    });
  } catch (err) {
    const { httpStatus, userMessage, logSummary } = parseUpstreamGeminiError(err, isId);
    console.warn('Gemini assist issue:', logSummary);
    res.status(httpStatus).json({ error: userMessage });
  }
}
