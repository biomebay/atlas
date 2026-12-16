import { type PageContextServer } from "vike/types";
import { redirect } from "vike/abort";
import { getIsAuthed } from "@/shared/models/app/utils";
import { withAuthNext } from "@/shared/lib/auth-redirect";

export function guard(pageCtx: PageContextServer) {
  if (getIsAuthed(pageCtx.snapshot)) return;

  const path = `${pageCtx.urlPathname}${pageCtx.urlParsed.searchOriginal ?? ""}`;
  throw redirect(withAuthNext("/auth", path));
}
