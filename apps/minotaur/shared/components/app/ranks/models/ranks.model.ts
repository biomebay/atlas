import { atom, reatomAsync, withAbort, withDataAtom, withErrorAtom, withStatusesAtom } from "@reatom/framework"
import { client } from "@/shared/lib/client-wrapper"
import { logError } from "@/shared/lib/log"

export type RanksPayload = ExtractApiData<"getServerRanks">["data"]
export type Rank = RanksPayload["ranks"][number]

export const ranksFetch = reatomAsync(async (ctx) => {
  return await ctx.schedule(() => client.get("/server/ranks", {
    signal: ctx.controller.signal,
  }))
}, {
  name: "ranks.fetch",
  onReject: (_, error) => logError(error),
}).pipe(
  withAbort(),
  withDataAtom(null),
  withStatusesAtom(),
  withErrorAtom(),
)

export const currentRankAtom = atom((ctx) => {
  const data = ctx.spy(ranksFetch.dataAtom)
  if (!data) return null

  return [...data.ranks]
    .sort((left, right) => left.playtimeSeconds - right.playtimeSeconds)
    .filter((rank) => rank.earned)
    .at(-1) ?? null
}, "ranks.currentRank")

export const nextRankAtom = atom((ctx) => {
  const data = ctx.spy(ranksFetch.dataAtom)
  if (!data) return null

  return data.next ?? data.ranks.find((rank) => !rank.earned) ?? null
}, "ranks.nextRank")

export const progressPercentAtom = atom((ctx) => {
  const data = ctx.spy(ranksFetch.dataAtom)
  const next = ctx.spy(nextRankAtom)

  if (!data) return 0
  if (!next) return 100

  return rankProgress(data.playtimeSeconds, next.playtimeSeconds)
}, "ranks.progressPercent")

export const remainingSecondsAtom = atom((ctx) => {
  const data = ctx.spy(ranksFetch.dataAtom)
  const next = ctx.spy(nextRankAtom)

  if (!data || !next) return 0

  return Math.max(0, next.playtimeSeconds - data.playtimeSeconds)
}, "ranks.remainingSeconds")

export const isUnauthorizedAtom = atom((ctx) =>
  ctx.spy(ranksFetch.errorAtom)?.message === "Unauthorized",
"ranks.unauthorized")

export const rankProgress = (playtimeSeconds: number, thresholdSeconds: number) => {
  if (thresholdSeconds <= 0) return 100

  return Math.min(100, Math.max(0, Math.floor(playtimeSeconds / thresholdSeconds * 100)))
}

export const isGrandfathered = (rank: Rank, playtimeSeconds: number) =>
  rank.grantedAt !== null && playtimeSeconds < rank.playtimeSeconds
