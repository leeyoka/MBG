import {
  ApiRequestLike,
  ApiResponseLike,
  getJsonBody,
  handleCorsAndMethod,
  searchYouTubeVideos,
} from '../_lib/mbgCore.js';

export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  if (!handleCorsAndMethod(req, res, 'POST')) return;

  const body = getJsonBody<{
    ingredients?: string[];
    allergies?: string[];
    customQuery?: string;
    lang?: 'en' | 'id';
  }>(req);
  const isId = body.lang === 'id';

  try {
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
    res.status(200).json({
      query: finalQuery,
      videos,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'YouTube recommendation lookup failed.';
    console.error('YouTube match error:', message);
    res.status(500).json({ error: message });
  }
}
