import {
  atom, reatomAsync,
  withAbort, withErrorAtom, withStatusesAtom,
  type AsyncCtx, type Ctx,
} from "@reatom/framework"
import { createOptimisticToggles } from "./optimistic-toggle"

export type OptimisticMapConfig<T, K extends string | number> = {
  name: string
  key: (item: T) => K
  fetch: (ctx: AsyncCtx) => Promise<T[]>
  request: (ctx: Ctx, item: T, next: boolean) => Promise<T | undefined>
  patch: (item: T, next: boolean) => T
  onSuccess?: (ctx: Ctx, result: T | undefined, next: boolean) => void
  onError?: (ctx: Ctx, error: unknown, next: boolean) => void
  onReject?: (ctx: Ctx, error: unknown) => void
}

export function createOptimisticMap<T, K extends string | number>(config: OptimisticMapConfig<T, K>) {
  const { name } = config
  const toggles = createOptimisticToggles<K>(`${name}.toggle`)
  const dataAtom = atom<Map<K, T>>(new Map(), `${name}.data`)
  const itemsAtom = atom((ctx) => [...ctx.spy(dataAtom).values()], `${name}.items`)

  const fetch = reatomAsync(async (ctx) => {
    return await ctx.schedule(() => config.fetch(ctx))
  }, {
    name: `${name}.fetch`,
    onFulfill: (ctx, items) => {
      dataAtom(ctx, new Map(items.map((item) => [config.key(item), item])))
    },
    onReject: config.onReject,
  }).pipe(
    withStatusesAtom(),
    withErrorAtom(),
    withAbort(),
  )

  const update = (ctx: Ctx, item: T, next: boolean) => {
    const key = config.key(item)

    return toggles.toggle(ctx, {
      key,
      next,
      set: (value) => {
        dataAtom(ctx, (current) => {
          const existing = current.get(key)
          if (!existing) return current

          const nextMap = new Map(current)
          nextMap.set(key, config.patch(existing, value))
          return nextMap
        })
      },
      request: (value) => config.request(ctx, item, value),
      onSuccess: (result, value) => {
        const next = result as unknown as T | undefined
        if (next) {
          dataAtom(ctx, (current) => {
            const nextMap = new Map(current)
            nextMap.set(key, next)
            return nextMap
          })
        }
        config.onSuccess?.(ctx, next, value)
      },
      onError: (error, value) => config.onError?.(ctx, error, value),
    })
  }

  return {
    dataAtom,
    itemsAtom,
    fetch,
    update,
    isPending: toggles.isPending,
  }
}
