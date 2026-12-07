import { buildAuthRedirect } from "@/shared/lib/auth-redirect"
import { logRouting } from "@/shared/lib/log"
import { getIsAuthed } from "@/shared/models/app/utils"
import { redirect } from "vike/abort"
import type { PageContextServer } from "vike/types"

export function guard(pageCtx: PageContextServer) {
  logRouting(pageCtx.urlPathname, "guard");

  const isAuth = getIsAuthed(pageCtx.snapshot)
  if (!isAuth) {
    throw redirect(buildAuthRedirect(pageCtx.urlParsed.pathname, pageCtx.urlParsed.searchOriginal))
  }
}