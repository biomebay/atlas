import { publicEnv } from '@/lib/env/public';

/**
 * Cookie-authenticated writes must come from the wiki origin. A browser always
 * sends `sec-fetch-site` and `origin` for cross-site requests; a missing origin
 * is a server-to-server call, which still needs a valid session cookie.
 */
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
      // an invalid site url must not open the check up
    }
  }

  return allowed.has(origin);
}
