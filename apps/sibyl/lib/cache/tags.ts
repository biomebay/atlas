/** Coarse cache tags: one per data family, invalidated together on edits. */
export const CACHE_TAGS = {
  pages: 'sibyl:pages',
  tree: 'sibyl:tree',
  servers: 'sibyl:servers',
} as const;
