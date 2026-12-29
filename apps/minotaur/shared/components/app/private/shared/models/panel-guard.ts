import { type PageContextServer } from "vike/types"
import { redirect } from "vike/abort"
import { getDataFromSnapshot } from "@/shared/models/app/utils"
import { PERMISSION } from "@repo/shared/types/gen/api/permissions"

const normalizePath = (path: string) => path.length > 1 ? path.replace(/\/$/, "") : path

/**
 * Base panel access plus the page permission from the server manifest.
 * Fails closed when a private page has no manifest entry.
 */
export function guardPanelPage(pageCtx: PageContextServer, path: string) {
  const user = getDataFromSnapshot("currentUser", pageCtx.snapshot)
  if (!user) throw redirect("/")

  if (user.meta.requires_two_factor === true) throw redirect("/")

  const permissions = user.meta.permissions
  if (!permissions.includes(PERMISSION.configPanelRead)) throw redirect("/")

  const manifest = getDataFromSnapshot("panelManifest", pageCtx.snapshot)
  if (!manifest) {
    if (normalizePath(path) === "/private") return
    throw redirect("/private/")
  }

  const required = manifest.guards[normalizePath(path)]
  if (!required) {
    if (normalizePath(path) === "/private") return
    throw redirect("/private/")
  }

  if (required.length > 0 && !required.some((permission) => permissions.includes(permission))) {
    throw redirect("/private/")
  }
}
