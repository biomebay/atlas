import { client } from "@/shared/lib/client-wrapper"
import {
  action, atom, reatomAsync,
  withAssign, withCache, withDataAtom, withErrorAtom, withStatusesAtom,
} from "@reatom/framework"
import { toast } from "sonner"
import { createOptimisticToggles } from "../../shared/models/factories/optimistic-toggle"
import { translate } from "@/shared/locales/helpers"

export type SocialPayload = ExtractApiData<"getPrivatedSocialsList">["data"][number]

const socialsToggles = createOptimisticToggles<string>("socials.toggle")

export const getSocialIsUpdating = (value: string) => socialsToggles.isPending(value)

export const socials = atom(null, "socials").pipe(
  withAssign((_, name) => ({
    fetch: reatomAsync(async (ctx) => {
      return await ctx.schedule(() => client.get("/privated/socials/list"))
    }, {
      name: `${name}.fetch`,
    }).pipe(
      withDataAtom([]),
      withCache({ swr: false }),
      withStatusesAtom(),
      withErrorAtom()
    ),
    update: action((ctx, value: string, isAvailable: boolean) => {
      socialsToggles.toggle(ctx, {
        key: value,
        next: isAvailable,
        set: (next) => socials.fetch.dataAtom(ctx, (state) =>
          state.map((social) => social.value === value ? { ...social, isAvailable: next } : social)
        ),
        request: (next) => client
          .post("/privated/socials/{value}/edit", {
            json: { isAvailable: next },
            params: { path: { value } },
          }),
        onSuccess: (result) => {
          const social = result as SocialPayload
          socials.fetch.dataAtom(ctx, (state) =>
            state.map((item) => item.value === social.value ? social : item)
          )
          toast.success(translate["panel.socials-updated"]())
        },
        onError: () => {
          toast.error(translate["panel.socials-update-error"]())
        },
      })
    }, `${name}.update`)
  }))
)
