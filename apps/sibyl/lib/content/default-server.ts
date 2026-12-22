/**
 * Default wiki server: short URLs (`/armor`), other servers live under a prefix
 * (`/muffin/armor`). Standalone so scripts and clients do not pull server code.
 */
export const DEFAULT_SERVER = 'bisquite';

export type Server = {
  id: string;
  /** Cyrillic display name from `/server/status`. */
  name: string;
  /** English display name from `/server/status`. */
  nameEn: string;
  mapUrl: string | null;
  image: string | null;
};

/** Display name for the reading locale. */
export function serverDisplayName(
  server: Pick<Server, 'id' | 'name' | 'nameEn'>,
  locale?: string,
): string {
  if (locale === 'en') return server.nameEn || server.name || server.id;
  return server.name || server.nameEn || server.id;
}

/** Split route segments into `server` and `slug`; `/armor` belongs to the default server. */
export function resolveRoute(
  segments: string[],
  servers: readonly Pick<Server, 'id'>[],
): { server: string; slug: string } {
  const [first, ...rest] = segments;
  if (first && first !== DEFAULT_SERVER && servers.some((server) => server.id === first)) {
    return { server: first, slug: rest.join('/') };
  }

  return { server: DEFAULT_SERVER, slug: segments.join('/') };
}

/** Public URL of a page; the default server has no prefix. */
export function pageUrl(server: string, slug: string): string {
  const path = slug ? `/${slug}` : '';
  return server === DEFAULT_SERVER ? path || '/' : `/${server}${path}`;
}

/** Public URL segments, for markdown and image routes. */
export function pagePath(server: string, slug: string): string[] {
  const parts = slug ? slug.split('/') : [];
  return server === DEFAULT_SERVER ? parts : [server, ...parts];
}
