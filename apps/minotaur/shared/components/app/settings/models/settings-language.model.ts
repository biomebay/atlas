import { action, atom, withAssign } from "@reatom/framework"
import type { Locale } from "@/paraglide/runtime"

/** Locale temporarily previewed on hover/focus before it is applied. */
export const languagePreview = atom(null, "languagePreview").pipe(
  withAssign((_, name) => ({
    locale: atom<Locale | null>(null, `${name}.locale`),
    set: action((ctx, locale: Locale | null) => {
      languagePreview.locale(ctx, locale)
    }, `${name}.set`),
  })),
)
