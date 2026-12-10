import { action, atom } from "@reatom/framework"

export type DraftFormConfig<Draft, Item> = {
  name: string
  empty: Draft
  toDraft: (item: Item) => Draft
  /** Defaults to a shallow field comparison. */
  isEqual?: (a: Draft, b: Draft) => boolean
  validate?: (draft: Draft) => boolean
}

const shallowEqual = <T extends Record<string, unknown>>(a: T, b: T) =>
  Object.keys(a).every((key) => Object.is(a[key], b[key]))

export function createDraftForm<Draft extends Record<string, unknown>, Item>(
  config: DraftFormConfig<Draft, Item>,
) {
  const { name } = config
  const equal = config.isEqual ?? shallowEqual<Draft>
  const draftAtom = atom<Draft>({ ...config.empty }, `${name}.draft`)
  const originalAtom = atom<Item | null>(null, `${name}.original`)

  const isDirtyAtom = atom((ctx) => {
    const original = ctx.spy(originalAtom)
    if (!original) return false

    return !equal(ctx.spy(draftAtom), config.toDraft(original))
  }, `${name}.isDirty`)

  const isValidAtom = atom((ctx) => (
    config.validate ? config.validate(ctx.spy(draftAtom)) : true
  ), `${name}.isValid`)

  const set = action((ctx, patch: Partial<Draft>) => {
    draftAtom(ctx, { ...ctx.get(draftAtom), ...patch })
  }, `${name}.set`)

  const reset = action((ctx) => {
    draftAtom(ctx, { ...config.empty })
    originalAtom(ctx, null)
  }, `${name}.reset`)

  const open = action((ctx, item: Item) => {
    originalAtom(ctx, item)
    draftAtom(ctx, config.toDraft(item))
  }, `${name}.open`)

  return {
    draftAtom,
    originalAtom,
    isDirtyAtom,
    isValidAtom,
    set,
    reset,
    open,
    close: reset,
  }
}
