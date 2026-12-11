/**
 * Cache tags for `unstable_cache` entries. Invalidation is coarse on purpose:
 * the wiki is small and edits are rare, so one tag per data family keeps the
 * write path simple and avoids stale sidebar titles.
 */
export const CACHE_TAGS = {
  pages: 'sibyl:pages',
  tree: 'sibyl:tree',
  servers: 'sibyl:servers',
} as const;
