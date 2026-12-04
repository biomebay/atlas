import { logError } from "@/shared/lib/log";
import {
  reatomAsync,
  withCache, withDataAtom, withErrorAtom, withRetry, withStatusesAtom
} from "@reatom/framework";
import { client } from "@/shared/lib/client-wrapper";
import { playerState } from "./player.model";
import { atom, withAssign } from "@reatom/framework";

export type PlayerActivityPayload = ExtractApiData<"getServerActivityNowByNickname">["data"]

export type PlayerActivityDailyPayload = ExtractApiData<"getServerActivityDailyByNickname">["data"]
export type PlayerActivityDay = PlayerActivityDailyPayload["days"][number]

export const playerActivity = atom(null, "playerActivity").pipe(
  withAssign((_, name) => ({
    online: atom(null, `${name}.online`).pipe(
      withAssign((_, name) => ({
        fetch: reatomAsync(async (ctx, nickname: string) => {
          return await ctx.schedule(() => client
            .get("/server/activity/now/{nickname}", {
              params: { path: { nickname } },
              retry: 1,
            })
          )
        }, {
          name: `${name}.fetch`,
          onReject: (_, e) => logError(e)
        }).pipe(
          withDataAtom(null),
          withStatusesAtom(),
          withRetry(),
          withErrorAtom()
        )
      }))
    ),
    daily: atom(null, `${name}.daily`).pipe(
      withAssign((_, name) => ({
        fetch: reatomAsync(async (ctx, nickname: string) => {
          return await ctx.schedule(() => client
            .get("/server/activity/daily/{nickname}", {
              params: { path: { nickname }, query: { days: "365" } },
              retry: 1,
            })
          )
        }, {
          name: `${name}.fetch`,
          onReject: (_, e) => logError(e)
        }).pipe(
          withDataAtom(null),
          withStatusesAtom(),
          withCache({ swr: false }),
          withRetry(),
          withErrorAtom()
        )
      }))
    ),
    location: atom(null, `${name}.location`).pipe(
      withAssign((_, name) => ({
        fetch: reatomAsync(async (ctx, nickname: string) => {
          return await ctx.schedule(() =>
            client.get("/server/location/{nickname}", { retry: 1, params: { path: { nickname } } })
          )
        }, {
          name: `${name}.fetch`,
          onReject: (_, e) => logError(e)
        }).pipe(
          withDataAtom(null),
          withStatusesAtom(),
          withCache({ swr: false }),
          withErrorAtom()
        )
      }))
    )
  }))
)

playerState.nickname.onChange((ctx, state) => {
  // The payload belongs to one nickname; drop it before the next request so
  // the page never renders another player's activity or location.
  playerActivity.online.fetch.dataAtom.reset(ctx)
  playerActivity.location.fetch.dataAtom.reset(ctx)
  if (state) playerActivity.online.fetch(ctx, state)
})
