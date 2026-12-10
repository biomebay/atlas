import type { Permission } from "@repo/shared/types/gen/api/permissions"
import { atom } from "@reatom/framework"
import { withSearchParamsPersist } from "@reatom/url"

export type PanelTab<T extends string = string> = {
  value: T
  title: string
  /** Any permission grants access; omitted = page guard only. */
  permissions?: Permission[]
}

export const hasTabAccess = (tab: PanelTab, permissions: string[]) =>
  !tab.permissions || tab.permissions.length === 0
  || tab.permissions.some((permission) => permissions.includes(permission))

/** `?tab=` deep link; unknown values fall back. */
export const createTabAtom = <T extends string>(
  name: string,
  tabs: readonly PanelTab<T>[],
  fallback: T,
) => atom<T>(fallback, name).pipe(
  withSearchParamsPersist("tab", (value = fallback) => (
    tabs.some((tab) => tab.value === value) ? value as T : fallback
  )),
)
