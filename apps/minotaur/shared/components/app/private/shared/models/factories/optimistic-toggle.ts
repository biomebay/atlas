import { atom, reatomAsync, reatomMap } from "@reatom/framework"

export type OptimisticToggleInput<K extends string | number, R = unknown> = {
  key: K
  next: boolean
  /** Applies the optimistic value immediately. */
  set: (value: boolean) => void
  /** Performs the request; the result is passed to `onSuccess`. */
  request: (value: boolean) => Promise<R>
  onSuccess?: (result: R, value: boolean) => void
  onError?: (error: unknown, value: boolean) => void
}

/**
 * Shared optimistic toggle for switches: one pending flag per key, the value
 * flips immediately, a rejected request flips it back. Models keep ownership of
 * the actual state and the request; this only centralises the lifecycle.
 */
export const createOptimisticToggles = <K extends string | number>(name: string) => {
  const pending = reatomMap<K, boolean>()
  const isPending = (key: K) => atom((ctx) => ctx.spy(pending).get(key) ?? false)

  const toggle = reatomAsync(async (ctx, input: OptimisticToggleInput<K>) => {
    if (ctx.get(pending).get(input.key)) return

    pending.set(ctx, input.key, true)
    input.set(input.next)

    try {
      const result = await ctx.schedule(() => input.request(input.next))
      input.onSuccess?.(result, input.next)
    } catch (error) {
      input.set(!input.next)
      input.onError?.(error, input.next)
    } finally {
      pending.delete(ctx, input.key)
    }
  }, { name })

  return { pending, isPending, toggle }
}
