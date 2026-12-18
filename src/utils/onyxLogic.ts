import type { QuotaStats } from '../types';

export const APP_BASE_URL = 'https://vox-hub-wine.vercel.app';
export const DM_MESSAGE_CAP = 75;
export const ADMIN_DEFAULT_PIN = '2008';

export function buildShareUrl(pathAndQuery: string): string {
  const normalized = pathAndQuery.startsWith('/') ? pathAndQuery : `/${pathAndQuery}`;
  return `${APP_BASE_URL}${normalized}`;
}

export function parseYoutubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const normalized = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }

      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live')) {
        const candidate = parts[1];
        return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function trimDmMessagesToCap<T extends { id: string; createdAt: number }>(
  messages: T[],
  maxLimit: number = DM_MESSAGE_CAP
): { kept: T[]; prunedIds: string[] } {
  const sorted = [...messages].sort((a, b) => a.createdAt - b.createdAt);
  if (sorted.length <= maxLimit) {
    return { kept: sorted, prunedIds: [] };
  }
  const excessCount = sorted.length - maxLimit;
  const pruned = sorted.slice(0, excessCount);
  const kept = sorted.slice(excessCount);
  return {
    kept,
    prunedIds: pruned.map((m) => m.id),
  };
}

export function shouldAutoDeleteRoom(participantUids: string[]): boolean {
  return participantUids.length === 0;
}

export function generateFourDigitTag(uidSeed?: string): string {
  if (uidSeed && uidSeed.length > 0) {
    let hash = 0;
    for (let i = 0; i < uidSeed.length; i++) {
      hash = (hash * 31 + uidSeed.charCodeAt(i)) % 9000;
    }
    return String(1000 + Math.abs(hash));
  }
  return String(1000 + Math.floor(Math.random() * 9000));
}

export function parseFriendTagQuery(input: string): { username?: string; tag?: string } {
  const cleaned = input.trim();
  if (!cleaned) return {};

  if (cleaned.includes('#')) {
    const [rawName, rawTag] = cleaned.split('#');
    const tagDigits = (rawTag || '').replace(/\D/g, '').slice(0, 4);
    return {
      username: rawName.trim() || undefined,
      tag: tagDigits || undefined,
    };
  }

  if (/^\d{4}$/.test(cleaned)) {
    return { tag: cleaned };
  }

  return { username: cleaned };
}

export function verifyAdminPin(pin: string, expected: string = ADMIN_DEFAULT_PIN): boolean {
  return /^\d{4}$/.test(pin) && pin === expected;
}

export function calculateLocalStorageBytes(storageObj?: Record<string, string>): number {
  if (storageObj) {
    return Object.entries(storageObj).reduce((acc, [key, val]) => {
      return acc + (key.length + (val ? val.length : 0)) * 2;
    }, 0);
  }
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  let total = 0;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key) {
        const val = window.localStorage.getItem(key) || '';
        total += (key.length + val.length) * 2;
      }
    }
  } catch {
    return 0;
  }
  return total;
}

export function estimateQuotaStats(
  localStorageBytes: number,
  firestoreDocCount: number,
  firestoreEstimatedBytes: number
): QuotaStats {
  return {
    localStorageBytes,
    localStorageLimitBytes: 5 * 1024 * 1024, // 5 MB standard browser budget
    firestoreDocCount,
    firestoreEstimatedBytes,
    firestoreSparkLimitBytes: 1024 * 1024 * 1024, // 1 GiB Spark Plan storage
  };
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getIceServersConfig(
  meteredTurnUsername?: string,
  meteredTurnCredential?: string
): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.relay.metered.ca:80' },
  ];

  if (meteredTurnUsername && meteredTurnCredential) {
    servers.push(
      {
        urls: 'turn:global.relay.metered.ca:80',
        username: meteredTurnUsername,
        credential: meteredTurnCredential,
      },
      {
        urls: 'turn:global.relay.metered.ca:443',
        username: meteredTurnUsername,
        credential: meteredTurnCredential,
      },
      {
        urls: 'turns:global.relay.metered.ca:443?transport=tcp',
        username: meteredTurnUsername,
        credential: meteredTurnCredential,
      }
    );
  }

  return servers;
}

export function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'OH';
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}
