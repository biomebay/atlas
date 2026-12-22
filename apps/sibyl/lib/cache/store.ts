/** Tagged in-memory cache, invalidated by tag on edits and syncs. */
type CacheEntry = {
  value?: unknown;
  promise?: Promise<unknown>;
  expiresAt: number;
  tags: readonly string[];
};

const cacheGlobal = globalThis as { __sibylCache?: Map<string, CacheEntry> };
const store: Map<string, CacheEntry> = (cacheGlobal.__sibylCache ??= new Map());

export function cached<Args extends unknown[], Result>(
  name: string,
  tags: readonly string[],
  ttlMs: number,
  load: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  return (...args: Args) => {
    const key = `${name}:${JSON.stringify(args)}`;
    const now = Date.now();
    const existing = store.get(key);

    if (existing && existing.expiresAt > now) {
      return existing.promise
        ? (existing.promise as Promise<Result>)
        : Promise.resolve(existing.value as Result);
    }

    const entry: CacheEntry = { expiresAt: Number.POSITIVE_INFINITY, tags };
    const promise = load(...args).then(
      (value) => {
        entry.value = value;
        entry.promise = undefined;
        entry.expiresAt = Date.now() + ttlMs;
        return value;
      },
      (error: unknown) => {
        if (store.get(key) === entry) store.delete(key);
        throw error;
      },
    );

    entry.promise = promise;
    store.set(key, entry);
    return promise;
  };
}

export function invalidateTags(tags: readonly string[]): void {
  if (tags.length === 0) return;
  const invalidated = new Set(tags);
  for (const [key, entry] of store) {
    if (entry.tags.some((tag) => invalidated.has(tag))) store.delete(key);
  }
}
