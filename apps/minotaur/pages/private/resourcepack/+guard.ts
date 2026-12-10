import { type PageContextServer } from "vike/types"
import { guardPanelPage } from "@/shared/components/app/private/shared/models/panel-guard"

export function guard(pageCtx: PageContextServer) {
  guardPanelPage(pageCtx, "/private/resourcepack")
}
