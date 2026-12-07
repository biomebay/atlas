import { type PageContextServer } from "vike/types"
import { redirect } from "vike/abort"
import { getIsAuthed } from "@/shared/models/app/utils"
import { buildAuthRedirect } from "@/shared/lib/auth-redirect"
import { logRouting } from "@/shared/lib/log";

export function guard(pageCtx: PageContextServer) {
  logRouting(pageCtx.urlPathname, "guard");

  const isAuth = getIsAuthed(pageCtx.snapshot)
  if (!isAuth) {
    throw redirect(buildAuthRedirect(pageCtx.urlParsed.pathname, pageCtx.urlParsed.searchOriginal))
  }
}
