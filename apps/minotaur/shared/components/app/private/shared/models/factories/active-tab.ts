import { action, atom, type AtomMut, type Ctx } from "@reatom/framework"
import { currentUserState } from "@/shared/models/current-user/index.model"
import { hasTabAccess, type PanelTab } from "../tabs.model"

export type ActiveTabConfig<T extends string> = {
  name: string
  tabAtom: AtomMut<T>
  tabs: readonly PanelTab<T>[] | ((ctx: Ctx) => readonly PanelTab<T>[])
}

/** `normalize` writes the allowed fallback back to the URL atom. */
export function createActiveTab<T extends string>({ name, tabAtom, tabs }: ActiveTabConfig<T>) {
  const activeAtom = atom((ctx) => {
    const permissions = ctx.spy(currentUserState.perms) ?? []
    const tab = ctx.spy(tabAtom)
    const currentTabs = typeof tabs === "function" ? tabs(ctx) : tabs
    const allowed = currentTabs.filter((item) => hasTabAccess(item, permissions))

    return allowed.some((item) => item.value === tab) ? tab : allowed[0]?.value
  }, `${name}.active`)

  const normalize = action((ctx) => {
    const active = ctx.get(activeAtom)
    if (active && active !== ctx.get(tabAtom)) tabAtom(ctx, active)
  }, `${name}.normalize`)

  return { activeAtom, normalize }
}
