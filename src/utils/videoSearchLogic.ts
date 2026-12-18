import type { VideoSource } from '../types';

export interface PlatformConfigItem {
  id: string;
  source?: VideoSource;
  label: string;
  placeholder: string;
  available: boolean;
  iconKey: 'youtube' | 'dailymotion' | 'archive' | 'cinexma' | 'cinelite' | 'vivarium' | 'arrowtv';
}

export const PLATFORMS_CONFIG: PlatformConfigItem[] = [
  {
    id: 'youtube',
    source: 'youtube',
    label: 'YouTube',
    placeholder: "YouTube'da ara...",
    available: true,
    iconKey: 'youtube',
  },
  {
    id: 'dailymotion',
    source: 'dailymotion',
    label: 'Dailymotion',
    placeholder: "Dailymotion'da ara...",
    available: true,
    iconKey: 'dailymotion',
  },
  {
    id: 'archive',
    source: 'archive',
    label: 'Arşiv Filmleri',
    placeholder: 'Klasik film ara (örn: chaplin)...',
    available: true,
    iconKey: 'archive',
  },
  {
    id: 'cinexma',
    label: 'Cinexma',
    placeholder: 'Cinexma kataloğu yakında...',
    available: false,
    iconKey: 'cinexma',
  },
  {
    id: 'cinelite',
    label: 'CineLite',
    placeholder: 'CineLite kataloğu yakında...',
    available: false,
    iconKey: 'cinelite',
  },
  {
    id: 'vivarium',
    label: 'Vivarium',
    placeholder: 'Vivarium kataloğu yakında...',
    available: false,
    iconKey: 'vivarium',
  },
  {
    id: 'arrowtv',
    label: 'ArrowTV',
    placeholder: 'ArrowTV kataloğu yakında...',
    available: false,
    iconKey: 'arrowtv',
  },
];

export interface VideoSearchResult {
  id: string;
  source: VideoSource;
  title: string;
  thumbnailUrl: string;
  durationLabel: string;
  subtitle?: string;
}

export function formatVideoDuration(seconds?: number | null): string {
  if (seconds === -1) return 'Canlı';
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) {
    return 'Süre yok';
  }
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (h > 0) {
    return `${h}:${pad(m)}:${pad(s)}`;
  }
  return `${pad(m)}:${pad(s)}`;
}

export function extractPipedVideoId(urlPath: string): string | null {
  if (!urlPath) return null;
  const match = urlPath.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (match && match[1]) return match[1];
  const short = urlPath.match(/\/([a-zA-Z0-9_-]{11})$/);
  return short && short[1] ? short[1] : null;
}

export function buildVideoEmbedUrl(source: VideoSource, videoId: string): string {
  const cleanId = encodeURIComponent(videoId.trim());
  switch (source) {
    case 'dailymotion':
      return `https://www.dailymotion.com/embed/video/${cleanId}`;
    case 'archive':
      return `https://archive.org/embed/${cleanId}`;
    case 'youtube':
    default:
      return `https://www.youtube-nocookie.com/embed/${cleanId}?rel=0`;
  }
}

export function parseDailymotionResponse(payload: unknown): VideoSearchResult[] {
  if (!payload || typeof payload !== 'object') return [];
  const list = (payload as { list?: unknown }).list;
  if (!Array.isArray(list)) return [];

  return list
    .map((item): VideoSearchResult | null => {
      if (!item || typeof item !== 'object') return null;
      const row = item as {
        id?: unknown;
        title?: unknown;
        thumbnail_url?: unknown;
        duration?: unknown;
      };
      if (typeof row.id !== 'string' || !row.id) return null;
      return {
        id: row.id,
        source: 'dailymotion',
        title: typeof row.title === 'string' && row.title.trim() ? row.title : 'Dailymotion Videosu',
        thumbnailUrl: typeof row.thumbnail_url === 'string' ? row.thumbnail_url : '',
        durationLabel: formatVideoDuration(
          typeof row.duration === 'number' ? row.duration : undefined
        ),
        subtitle: 'Dailymotion',
      };
    })
    .filter((x): x is VideoSearchResult => Boolean(x));
}

export function parseArchiveResponse(payload: unknown): VideoSearchResult[] {
  if (!payload || typeof payload !== 'object') return [];
  const docs = (payload as { response?: { docs?: unknown } }).response?.docs;
  if (!Array.isArray(docs)) return [];

  return docs
    .map((item): VideoSearchResult | null => {
      if (!item || typeof item !== 'object') return null;
      const row = item as {
        identifier?: unknown;
        title?: unknown;
        description?: unknown;
      };
      if (typeof row.identifier !== 'string' || !row.identifier) return null;
      const rawTitle = Array.isArray(row.title) ? row.title[0] : row.title;
      return {
        id: row.identifier,
        source: 'archive',
        title: typeof rawTitle === 'string' && rawTitle.trim() ? rawTitle : row.identifier,
        thumbnailUrl: `https://archive.org/services/img/${encodeURIComponent(row.identifier)}`,
        durationLabel: 'Arşiv Filmi',
        subtitle: 'Internet Archive',
      };
    })
    .filter((x): x is VideoSearchResult => Boolean(x));
}

export function parsePipedSearchResponse(payload: unknown): VideoSearchResult[] {
  if (!payload || typeof payload !== 'object') return [];
  const items = (payload as { items?: unknown }).items;
  if (!Array.isArray(items)) return [];

  return items
    .map((item): VideoSearchResult | null => {
      if (!item || typeof item !== 'object') return null;
      const row = item as {
        url?: unknown;
        type?: unknown;
        title?: unknown;
        thumbnail?: unknown;
        duration?: unknown;
        uploaderName?: unknown;
      };
      if (row.type && row.type !== 'stream') return null;
      if (typeof row.url !== 'string') return null;
      const id = extractPipedVideoId(row.url);
      if (!id) return null;

      return {
        id,
        source: 'youtube',
        title: typeof row.title === 'string' && row.title.trim() ? row.title : 'YouTube Videosu',
        thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        durationLabel: formatVideoDuration(
          typeof row.duration === 'number' ? row.duration : undefined
        ),
        subtitle: typeof row.uploaderName === 'string' ? row.uploaderName : 'YouTube',
      };
    })
    .filter((x): x is VideoSearchResult => Boolean(x))
    .slice(0, 12);
}
