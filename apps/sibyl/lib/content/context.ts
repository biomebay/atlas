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

/** Resolve the request pathname into the current server, slug and locale. */
export async function getRouteContext(pathname = '/') {
  const [servers, locale] = await Promise.all([getServers(), getLocale()]);
  const segments = pathname.split('/').filter(Boolean).map(decodeSegment);
  const { server, slug } = resolveRoute(segments, servers);

  return { servers, locale, pathname, server, slug };
}
