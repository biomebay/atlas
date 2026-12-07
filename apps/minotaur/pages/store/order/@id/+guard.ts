import { type PageContextServer } from "vike/types"
import { redirect } from "vike/abort"
import { getDataFromSnapshot } from "@/shared/models/app/utils"
import { buildAuthRedirect } from "@/shared/lib/auth-redirect"

export function guard(pageCtx: PageContextServer) {
  const user = getDataFromSnapshot("currentUser", pageCtx.snapshot)
  if (!user) {
    throw redirect(buildAuthRedirect(pageCtx.urlParsed.pathname, pageCtx.urlParsed.searchOriginal))
  }
}
