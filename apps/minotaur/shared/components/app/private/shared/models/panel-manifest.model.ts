import { atom, type Ctx, onConnect, reatomAsync, withStatusesAtom } from "@reatom/framework"
import { client } from "@/shared/lib/client-wrapper"
import { withSsr } from "@/shared/models/ssr"

export const PANEL_MANIFEST_KEY = "panelManifest" as const
export type PanelManifest = ExtractApiData<"getPrivatedPanelManifest">["data"]

/** Hydrated from the SSR snapshot; the client fetch is only a fallback. */
export const panelManifestState = atom<PanelManifest | null>(null, PANEL_MANIFEST_KEY).pipe(
  withSsr(PANEL_MANIFEST_KEY),
)

let manifestCache: PanelManifest | null = null

export const panelManifest = {
  fetch: reatomAsync(async (ctx) => {
    if (manifestCache) {
      panelManifestState(ctx, manifestCache)
      return manifestCache
    }

    const data = await ctx.schedule(() => client.get("/privated/panel/manifest", {
      signal: ctx.controller.signal,
    }))
    manifestCache = data
    panelManifestState(ctx, data)
    return data
  }, {
    name: "panelManifest.fetch",
    onReject: (_, error) => console.error("PANEL_MANIFEST", error),
  }).pipe(
    withStatusesAtom(),
  ),
}

const ensureManifest = (ctx: Ctx) => {
  if (typeof window === "undefined") return
  if (ctx.get(panelManifestState)) return
  if (ctx.get(panelManifest.fetch.statusesAtom).isPending) return
  panelManifest.fetch(ctx)
}

onConnect(panelManifestState, ensureManifest)
// `snapshots.init` clears keys that are absent from the next page snapshot.
panelManifestState.onChange((ctx, state) => {
  if (!state) ensureManifest(ctx)
})
