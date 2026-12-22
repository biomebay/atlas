import { publicEnv } from '@/lib/env/public';

const VOLUME_ORIGIN = new URL(publicEnv.volumeUrl).origin;

/**
 * Rebuild a bucket URL (key, path or full URL) on the configured `VITE_VOLUME_URL`
 * host; returns `null` for empty or invalid input.
 */
export function buildVolumeUrl(value: string): string | null {
  const raw = value.trim();
  if (!raw) return null;

  try {
    const url = new URL(raw, `${VOLUME_ORIGIN}/`);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (url.pathname === '/') return null;
    return `${VOLUME_ORIGIN}${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
