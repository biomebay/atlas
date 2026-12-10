import { client } from "@/shared/lib/client-wrapper"
import {
  atom, reatomAsync,
  withAbort, withAssign, withDataAtom, withErrorAtom, withStatusesAtom,
} from "@reatom/framework"
import { withLocalStorage } from "@reatom/persist-web-storage"
import { notifyAboutRestrictRole } from "../../shared/models/actions.model"

export type ReleaseChannel = "prod" | "dev"
export type Release = ExtractApiData<"getPrivatedReleases">["data"][number]
export type ReleasePlatform = Release["platforms"][number]

export const RELEASE_CHANNELS: { label: string, value: ReleaseChannel }[] = [
  { label: "Prod", value: "prod" },
  { label: "Dev", value: "dev" },
]

export const releasesState = atom(null, "releasesState").pipe(
  withAssign((_, name) => ({
    channel: atom<ReleaseChannel>("prod", `${name}.channel`).pipe(
      withLocalStorage({ key: "privated-releases-channel" })
    )
  }))
)

export const releases = atom(null, "releases").pipe(
  withAssign((_, name) => ({
    fetch: reatomAsync(async (ctx) => {
      const channel = ctx.get(releasesState.channel)

      return await ctx.schedule(() => client
        .get("/privated/releases", {
          params: { query: { channel } }
        })
      )
    }, {
      name: `${name}.fetch`,
      onReject: (_, e) => notifyAboutRestrictRole(e),
    }).pipe(
      withDataAtom(null),
      withStatusesAtom(),
      withErrorAtom(),
      withAbort()
    )
  }))
)

releasesState.channel.onChange((ctx) => {
  // Reset the feed when the channel changes.
  releases.fetch.abort(ctx)
  releases.fetch.dataAtom.reset(ctx)
  releases.fetch(ctx)
})

/** Download route URL. */
export function releaseDownloadUrl(
  base: string | undefined,
  channel: string,
  version: string,
  platform: string,
  file: string
) {
  const root = (base ?? "").replace(/\/$/, "")
  const path = [channel, version, platform, file].map(encodeURIComponent).join("/")

  return `${root}/privated/releases/${path}`
}
