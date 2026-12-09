import { atom, reatomAsync, withAssign, withErrorAtom, withStatusesAtom } from "@reatom/framework"
import { client } from "@/shared/lib/client-wrapper"
import { translate } from "@/shared/locales/helpers"
import { toast } from "sonner"
import { settings, settingsState } from "./settings.model"

export type SelfAgeBand = "<18" | "18+"

type AccountLegal = ExtractApiData<"getAccountLegal">["data"]

export const accountAgeState = atom(null, "accountAgeState").pipe(
  withAssign((_, name) => ({
    legal: atom<AccountLegal | null>(null, `${name}.legal`),
  })),
)

export const accountAge = atom(null, "accountAge").pipe(
  withAssign((_, name) => ({
    load: reatomAsync(async () => client.get("/account/legal"), {
      name: `${name}.load`,
      onFulfill: (ctx, legal) => {
        accountAgeState.legal(ctx, legal)
      },
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
    ),
    confirm: reatomAsync(async (_ctx, ageBand: SelfAgeBand) => {
      // `raw` until the OpenAPI contract includes the `<18` bucket.
      return await client.raw.put<AccountLegal>("/account/legal/age-band", {
        json: { ageBand },
      })
    }, {
      name: `${name}.confirm`,
      onFulfill: (ctx, legal) => {
        if (!legal) return

        accountAgeState.legal(ctx, legal)
        toast.success(translate["settings.account.sections.age.saved"]())

        if (ctx.get(settingsState.agePrompt)) {
          settingsState.agePrompt(ctx, false)
          settings.close(ctx)
        }
      },
      onReject: () => {
        toast.error(translate["settings.account.sections.age.error"]())
      },
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
    ),
  })),
)
