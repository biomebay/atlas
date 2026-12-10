import { action, atom, type Action } from "@reatom/framework"

/** Trailing debounce; the last call wins. */
export function createDebouncedAction<Params extends unknown[]>(
  name: string,
  target: Action<Params, unknown>,
  delay = 250,
) {
  const timerAtom = atom<ReturnType<typeof setTimeout> | null>(null, `${name}.timer`)

  const cancel = action((ctx) => {
    const timer = ctx.get(timerAtom)
    if (timer) clearTimeout(timer)
    timerAtom(ctx, null)
  }, `${name}.cancel`)

  const run = action((ctx, ...params: Params) => {
    const timer = ctx.get(timerAtom)
    if (timer) clearTimeout(timer)

    timerAtom(ctx, setTimeout(() => {
      timerAtom(ctx, null)
      target(ctx, ...params)
    }, delay))
  }, `${name}.run`)

  return { run, cancel, timerAtom }
}
