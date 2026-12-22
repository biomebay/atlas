import { publicEnv } from '@/lib/env/public';

/** Reject cross-site writes; a missing `Origin` is a server-to-server call. */
export function isSameOrigin(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') return false;

  const origin = request.headers.get('origin');
  if (!origin) return true;

  const allowed = new Set<string>();
  for (const value of [request.url, publicEnv.siteUrl]) {
    try {
      allowed.add(new URL(value).origin);
    } catch {
      // ignore an invalid site url
    }
  }

  return allowed.has(origin);
}
