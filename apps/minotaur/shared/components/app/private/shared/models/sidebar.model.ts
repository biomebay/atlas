import type { Permission } from "@repo/shared/types/gen/api/permissions"
import { currentUserState } from "@/shared/models/current-user/index.model";
import { translate } from "@/shared/locales/helpers";
import type { IconName } from "@/shared/ui/icon";
import { action, atom, withAssign, type CtxSpy } from "@reatom/framework";
import dayjs from "dayjs";
import { panelManifestState } from "./panel-manifest.model";
import { permissionsCatalog } from "./permissions-catalog.model";

export const sidebar = atom(null).pipe(
  withAssign((_, name) => ({
    isCollapsed: atom(false, `${name}.isCollapsed`)
  }))
)

export const toggleSidebar = action((ctx) => {
  sidebar.isCollapsed(ctx, (collapsed) => !collapsed)
}, "toggleSidebar")

export type PermissionItem = {
  name: string, title: string, danger: boolean
}
export type PermissionGroup = {
  key: string, title: string, items: PermissionItem[]
}

const translateKey = (key: string | undefined, fallback: string): string => {
  if (!key) return fallback

  const message = (translate as unknown as Record<string, (() => string) | undefined>)[key]
  return message?.() ?? fallback
}
export const permissionSearch = atom("", "permissionSearch")
export const permissionCopied = atom(false, "permissionCopied")

const permissionItems = (ctx: CtxSpy, perms: string[]): PermissionItem[] => {
  const catalog = ctx.spy(permissionsCatalog.fetch.dataAtom)
  const byName = new Map(catalog.map((item) => [item.name, item]))

  return perms.map((name) => {
    const item = byName.get(name as Permission)

    return {
      name,
      title: translateKey(item?.titleKey, name),
      danger: item?.dangerous ?? name.endsWith(".delete"),
    }
  })
}

/** Permissions by namespace, filtered by search. */
export const permissionGroupsAtom = atom((ctx): PermissionGroup[] => {
  const perms = ctx.spy(currentUserState.perms) ?? []
  const catalog = ctx.spy(permissionsCatalog.fetch.dataAtom)
  const byName = new Map(catalog.map((item) => [item.name, item]))
  const search = ctx.spy(permissionSearch).trim().toLowerCase()

  const filtered = permissionItems(ctx, perms).filter((item) =>
    !search
    || item.name.toLowerCase().includes(search)
    || item.title.toLowerCase().includes(search)
  )

  const byNamespace = new Map<string, PermissionItem[]>()
  for (const item of filtered) {
    const namespace = byName.get(item.name as Permission)?.namespace ?? item.name.split(".")[0] ?? "other"
    const bucket = byNamespace.get(namespace) ?? []
    bucket.push(item)
    byNamespace.set(namespace, bucket)
  }

  return [...byNamespace.entries()]
    .map(([key, items]) => ({
      key,
      title: translateKey(`private.permissions.namespaces.${key}`, key),
      items: items.sort((a, b) => (
        (byName.get(a.name as Permission)?.order ?? Number.MAX_SAFE_INTEGER)
        - (byName.get(b.name as Permission)?.order ?? Number.MAX_SAFE_INTEGER)
        || a.title.localeCompare(b.title, "ru")
      )),
    }))
    .sort((a, b) => {
      const aOrder = Math.min(...a.items.map((item) => byName.get(item.name as Permission)?.order ?? Number.MAX_SAFE_INTEGER))
      const bOrder = Math.min(...b.items.map((item) => byName.get(item.name as Permission)?.order ?? Number.MAX_SAFE_INTEGER))

      return aOrder - bOrder || a.title.localeCompare(b.title, "ru")
    })
})

export const permissionCountAtom = atom((ctx) =>
  (ctx.spy(currentUserState.perms) ?? []).length, "permissionCount")

export const permissionFilteredCountAtom = atom((ctx) =>
  ctx.spy(permissionGroupsAtom).reduce((sum, group) => sum + group.items.length, 0),
"permissionFilteredCount")

export function formatAccountDate(value: unknown) {
  if (typeof value !== "string" && typeof value !== "number") return "—";

  const date = dayjs(value);
  return date.isValid() ? date.format("DD.MM.YYYY") : "—";
}

export type SidebarLink = {
  title: string
  value: string
  permissions: Permission[]
  icon: IconName
  hasTabs?: boolean
}

export type SidebarGroup = {
  key: string, title: string, links: SidebarLink[]
}

export const sidebarGroupsAtom = atom((ctx): SidebarGroup[] => {
  const manifest = ctx.spy(panelManifestState)
  if (!manifest) return []

  return manifest.groups.map((group) => ({
    key: group.key,
    title: translateKey(group.titleKey, group.key),
    links: group.links.map((link) => ({
      title: translateKey(link.titleKey, link.titleKey),
      value: link.path,
      permissions: link.permissions,
      icon: `sprite:${link.iconKey}` as IconName,
      hasTabs: link.hasTabs,
    })),
  }))
}, "sidebarGroups")
