import type { VideoSource } from '../types';
import {
  parseArchiveResponse,
  parseDailymotionResponse,
  parsePipedSearchResponse,
  type VideoSearchResult,
} from '../utils/videoSearchLogic';

const PIPED_INSTANCES = [
  'https://api.piped.private.coffee',
  'https://pipedapi.kavin.rocks',
];

export async function searchVideosBySource(
  source: VideoSource,
  query: string,
  signal?: AbortSignal
): Promise<VideoSearchResult[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];

  if (source === 'dailymotion') {
    const url = `https://api.dailymotion.com/videos?search=${encodeURIComponent(
      cleanQuery
    )}&fields=id,title,thumbnail_url,duration&limit=12`;
    const res = await fetch(url, { signal });
    if (!res.ok) {
      throw new Error('Dailymotion araması sırasında bir hata oluştu.');
    }
    const data: unknown = await res.json();
    return parseDailymotionResponse(data);
  }

  if (source === 'archive') {
    const encodedTitle = encodeURIComponent(cleanQuery);
    const url = `https://archive.org/advancedsearch.php?q=title:(${encodedTitle})+AND+mediatype:(movies)&fl[]=identifier,title,description&rows=12&page=1&output=json`;
    const res = await fetch(url, { signal });
    if (!res.ok) {
      throw new Error('Arşiv Filmleri araması sırasında bir hata oluştu.');
    }
    const data: unknown = await res.json();
    return parseArchiveResponse(data);
  }

  // YouTube (Keyless Piped search)
  for (const base of PIPED_INSTANCES) {
    try {
      const url = `${base}/search?q=${encodeURIComponent(cleanQuery)}&filter=videos`;
      const res = await fetch(url, { signal });
      if (!res.ok) continue;
      const data: unknown = await res.json();
      const parsed = parsePipedSearchResponse(data);
      return parsed;
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') throw err;
    }
  }

  throw new Error('YouTube arama servisine şu anda ulaşılamıyor. Lütfen tekrar deneyin.');
}
