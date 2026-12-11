import { headers } from 'next/headers';
import { cache } from 'react';
import { getServers } from '@/lib/content/servers';
import { resolveRoute } from '@/lib/content/default-server';
import { getLocale } from '@/lib/i18n/locale';

function decodeSegment(segment: string) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/**
 * Everything the layout, the page and its metadata need to resolve a request.
 * Cached per request: `getServers`, `getPage` and the tree are not fetched twice
 * when `generateMetadata` and the page body run in the same render.
 *
 * The pathname comes from the proxy: a root layout gets no route params.
 */
export const getRouteContext = cache(async () => {
  const [servers, locale, requestHeaders] = await Promise.all([
    getServers(),
    getLocale(),
    headers(),
  ]);

  const pathname = requestHeaders.get('x-sibyl-path') ?? '/';
  const segments = pathname.split('/').filter(Boolean).map(decodeSegment);
  const { server, slug } = resolveRoute(segments, servers);

  return { servers, locale, pathname, server, slug };
});
