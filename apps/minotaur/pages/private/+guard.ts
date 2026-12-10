import { type PageContextServer } from "vike/types"
import { logRouting } from "@/shared/lib/log"
import { guardPanelPage } from "@/shared/components/app/private/shared/models/panel-guard"

export function guard(pageCtx: PageContextServer) {
  logRouting(pageCtx.urlPathname, "guard")
  guardPanelPage(pageCtx, "/private/")
}
