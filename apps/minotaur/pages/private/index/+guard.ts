import { type PageContextServer } from "vike/types";
import { redirect } from "vike/abort";
import { guardPanelPage } from "@/shared/components/app/private/shared/models/panel-guard";

const CONTENT_PARENTS = ["news", "banner", "event", "lands"]
const CONFIG_TABS = ["general", "socials", "roles", "dictionaries", "servers"]

/** Old config links (`?parent=`) moved to the content and api pages. */
export function guard(pageCtx: PageContextServer) {
  guardPanelPage(pageCtx, "/private/")

  const parent = pageCtx.urlParsed.search.parent
  if (typeof parent !== "string") return

  if (parent === "api") throw redirect("/private/api-keys")

  if (CONTENT_PARENTS.includes(parent)) {
    throw redirect(`/private/content?tab=${encodeURIComponent(parent)}`)
  }

  if (CONFIG_TABS.includes(parent)) {
    throw redirect(`/private?tab=${encodeURIComponent(parent)}`)
  }
}
