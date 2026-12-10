import type { PageContextServer } from 'vike/types';
import { createCtx } from '@reatom/framework';
import { currentUser, currentUserState } from "@/shared/models/current-user/index.model";
import { logRouting } from '@/shared/lib/log';
import { isBotRequest } from "@/shared/lib/helpers";
import { redirect } from 'vike/abort';
import { appState, type AppDictionaries, type AppOptionsPayload } from '@/shared/models/app/index.model';
import { setupUrlAtomSettings } from '@reatom/url';
import { snapshotAtom } from "@/shared/models/ssr";
import { client } from '@/shared/lib/client-wrapper';
import { currenciesAtom, fetchCurrencies, fetchSocials, initCookie, socialsAtom } from '@/shared/models/shared.model';
import { pageState } from '@/shared/models/page-context.model';
import { getIsMobile } from "@/shared/lib/helpers";
import { PERMISSION } from "@repo/shared/types/gen/api/permissions";
import {
  panelManifestState,
  type PanelManifest,
} from "@/shared/components/app/private/shared/models/panel-manifest.model";

async function fetchAppState(init: RequestInit) {
  return client.get("/app/options", init);
}
async function fetchAppDictionaries(init: RequestInit) {
  return client.get("/app/dictionaries", init);
}

const PANEL_MANIFEST_TTL = 60_000;
let panelManifestCache: { data: PanelManifest, at: number } | null = null;

/** Panel metadata is static; the TTL only bounds staleness after a deploy. */
async function fetchPanelManifest(headers: HeadersInit) {
  if (panelManifestCache && Date.now() - panelManifestCache.at < PANEL_MANIFEST_TTL) {
    return panelManifestCache.data;
  }

  const data = await client.get("/privated/panel/manifest", { headers, retry: 1 });
  panelManifestCache = { data, at: Date.now() };

  return data;
}

function fetchSharedData(ctx: ReturnType<typeof createCtx>) {
  return Promise.all([
    fetchCurrencies().then(r => currenciesAtom(ctx, r)),
    fetchSocials().then(r => socialsAtom(ctx, r))
  ]).catch(e => {
    console.error("SHARED_DATA", e)
  })
}

export async function onCreatePageContext(pageCtx: PageContextServer) {
  if (import.meta.env.DEV) {
    const url = new URL(pageCtx.urlOriginal);

    if (url.hostname === "localhost") {
      url.hostname = "127.0.0.1";
      url.port = "3006";
      throw redirect(url.toString());
    }
  }

  const { headers, urlPathname } = pageCtx;
  if (!headers) return;

  logRouting(urlPathname, "onCreatePageContext");

  const ctx = createCtx();

  function updateSnapshot() {
    pageCtx.snapshot = ctx.get(snapshotAtom)
  };

  function setupApp(opts: AppOptionsPayload, headers: Record<string, string>, dict: Nullable<AppDictionaries>) {
    appState.current.isMobile(ctx, getIsMobile(headers["user-agent"]))
    appState.dict(ctx, dict);
    appState.options(ctx, opts);

    pageState.urlParsed(ctx, pageCtx.urlParsed);
    pageState.urlPathname(ctx, pageCtx.urlPathname);
    pageState.routeParams(ctx, pageCtx.routeParams);

    initCookie(ctx, headers);
  };

  if (isBotRequest(headers, urlPathname)) {
    return updateSnapshot();
  }

  const url = new URL(urlPathname, `http://${headers["host"]}`);
  setupUrlAtomSettings(ctx, () => url)

  // Started in parallel with the required requests, but awaited before the
  // snapshot is built so currencies/socials are always available on the client.
  const sharedData = fetchSharedData(ctx);

  const [options, dictionaries] = await Promise.all([
    fetchAppState({ headers }),
    fetchAppDictionaries({ headers })
  ]).catch(e => {
    console.error("REQUIRED_DATA", e)
    throw redirect("/not-available")
  })

  setupApp(options, headers, dictionaries)

  await sharedData;

  if (!options.flags.isAuthed) {
    return updateSnapshot();
  }

  await client.get("/me", { headers, })
    .then(r => {
      currentUserState(ctx, r);
    })
    .catch(e => {
      console.error("CURRENT_USER", e)
      return currentUser.defineCurrentUserError(ctx, pageCtx, e)
    })

  const user = ctx.get(currentUserState)
  if (user?.meta.permissions.includes(PERMISSION.configPanelRead)) {
    await fetchPanelManifest(headers)
      .then((manifest) => panelManifestState(ctx, manifest))
      .catch((e) => console.error("PANEL_MANIFEST", e))
  }

  updateSnapshot();
};
