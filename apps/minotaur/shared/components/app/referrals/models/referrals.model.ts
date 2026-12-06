import { env } from "@/shared/env";
import { client } from "@/shared/lib/client-wrapper";
import { track } from "@/shared/lib/umami";
import { atom, reatomAsync, withAssign, withCache, withDataAtom, withErrorAtom, withStatusesAtom } from "@reatom/framework";

type ReferralListPayload = ExtractApiData<"getServerReferralsList">["data"]

export type Referral = ReferralListPayload[number]

export type ReferralStats = ExtractApiData<"getServerReferralsMe">["data"]
export type ReferralLink = ExtractApiData<"postServerReferralsLink">["data"]

export const referralLinkUrl = (token: string) => `${env.VITE_APP_URL}/auth?callback_query=${token}`

export const referrals = atom(null, "referrals").pipe(
  withAssign((_, name) => ({
    fetch: reatomAsync(async (ctx) => {
      return await ctx.schedule(() =>
        client.get("/server/referrals/list")
      )
    }, `${name}.fetch`).pipe(
      withDataAtom(null, (_, data) => data.length === 0 ? null : data),
      withCache({ swr: false }),
      withStatusesAtom(),
      withErrorAtom()
    ),
    stats: reatomAsync(async () => {
      return await client.get("/server/referrals/me")
    }, `${name}.stats`).pipe(
      withDataAtom(null),
      withStatusesAtom(),
      withErrorAtom()
    ),
    createLink: reatomAsync(async () => {
      return await client.post("/server/referrals/link")
    }, {
      name: `${name}.createLink`,
      onFulfill: () => track("referral:create"),
    }).pipe(
      withDataAtom(null),
      withStatusesAtom(),
      withErrorAtom()
    ),
  }))
)
