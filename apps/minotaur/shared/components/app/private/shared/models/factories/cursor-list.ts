import {
  action, atom, reatomAsync, spawn,
  withAbort, withConcurrency, withErrorAtom, withStatusesAtom,
  type AsyncCtx, type Atom, type Ctx,
} from "@reatom/framework"

export type CursorMeta = {
  hasNextPage: boolean
  endCursor?: string
}

export type CursorListConfig<T, Page> = {
  name: string
  fetchPage: (ctx: AsyncCtx, cursor?: string) => Promise<Page>
  items: (page: Page) => T[]
  meta: (page: Page) => CursorMeta
  key: (item: T) => string | number
  /** Append by default; live feeds prepend. */
  merge?: "append" | "prepend"
  /** Enables `canAutoLoadAtom`. */
  inViewAtom?: Atom<boolean>
  onReject?: (ctx: Ctx, error: unknown) => void
}

function mergeItems<T>(
  current: T[],
  next: T[],
  key: (item: T) => string | number,
  mode: "append" | "prepend",
) {
  const seen = new Set(current.map(key))
  const fresh = next.filter((item) => !seen.has(key(item)))

  return mode === "append" ? [...current, ...fresh] : [...fresh, ...current]
}

export function createCursorList<T, Page>(config: CursorListConfig<T, Page>) {
  const { name } = config
  const dataAtom = atom<T[]>([], `${name}.data`)
  const metaAtom = atom<CursorMeta | null>(null, `${name}.meta`)

  const fetch = reatomAsync(async (ctx) => {
    return await ctx.schedule(() => config.fetchPage(ctx))
  }, {
    name: `${name}.fetch`,
    onFulfill: (ctx, page) => {
      dataAtom(ctx, config.items(page))
      metaAtom(ctx, config.meta(page))
    },
    onReject: config.onReject,
  }).pipe(
    withStatusesAtom(),
    withErrorAtom(),
    withAbort(),
  )

  const loadMore = reatomAsync(async (ctx) => {
    const meta = ctx.get(metaAtom)
    if (!meta?.hasNextPage || !meta.endCursor) return null

    return await ctx.schedule(() => config.fetchPage(ctx, meta.endCursor))
  }, {
    name: `${name}.loadMore`,
    onFulfill: (ctx, page) => {
      if (!page) return

      dataAtom(ctx, (current) => mergeItems(
        current,
        config.items(page),
        config.key,
        config.merge ?? "append",
      ))
      metaAtom(ctx, config.meta(page))
    },
    onReject: config.onReject,
  }).pipe(
    withStatusesAtom(),
    withErrorAtom(),
    withAbort(),
    withConcurrency("first-in-win"),
  )

  const refresh = action((ctx) => {
    loadMore.abort(ctx)
    loadMore.errorAtom.reset(ctx)
    fetch.errorAtom.reset(ctx)
    metaAtom(ctx, null)
    dataAtom(ctx, [])
    fetch(ctx)
  }, `${name}.refresh`)

  const canAutoLoadAtom = atom((ctx) => {
    if (!config.inViewAtom) return false

    const inView = ctx.spy(config.inViewAtom)
    const meta = ctx.spy(metaAtom)
    const pending = ctx.spy(loadMore.statusesAtom).isPending
    const error = ctx.spy(loadMore.errorAtom)

    return Boolean(inView && meta?.hasNextPage && meta.endCursor && !pending && !error)
  }, `${name}.canAutoLoad`)

  const autoLoad = action((ctx) => {
    if (!ctx.get(canAutoLoadAtom)) return

    spawn(ctx, (spawnCtx) => loadMore(spawnCtx))
  }, `${name}.autoLoad`)

  return {
    dataAtom,
    itemsAtom: dataAtom,
    metaAtom,
    fetch,
    loadMore,
    refresh,
    canAutoLoadAtom,
    autoLoad,
  }
}
