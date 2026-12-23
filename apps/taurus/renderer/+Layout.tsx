import '@bprogress/core/css';
import "@/shared/styles/tailwind.css";
import "@/shared/styles/minecraft.css"
import "@/shared/styles/art-parallax.css";
import "@/shared/styles/version-switcher.css";

import { Toaster } from "@/shared/components/toaster";
import { usePageContext } from "vike-solid/usePageContext";
import { pageState } from '@/shared/models/page.model';
import { Footer } from '@/shared/components/footer';
import { Header } from '@/shared/components/header/header';
import { LayoutSettings } from '@/shared/components/settings/settings';
import { AssetPicker } from '@/shared/components/edit/asset-picker';
import { WeatherLayerRoot } from '@/shared/components/weather-layer';
import { ArtParallaxPage } from '@/shared/components/art-parallax-page';
import { VersionSwitcher } from '@/shared/components/version-switcher';
import { createEffect, type JSXElement } from 'solid-js';
import { useCtx } from '@reatom/npm-solid-js';
import { snapshotAtom } from '@/shared/models/ssr'
import { action, connectLogger, createCtx, type Ctx } from '@reatom/framework'
import { reatomContext } from '@reatom/npm-solid-js'
import type { PageContext } from 'vike/types';
import { getSiteVersion } from '@/shared/lib/site-version';

interface Fn<Args extends any[] = any[], Return = any> {
  (...a: Args): Return
}

const useCreateCtx = (extension?: Fn<[Ctx]>) => {
  const ctx = createCtx({ restrictMultipleContexts: false });
  extension?.(ctx);
  return ctx;
};

const ReatomProvider = (props: { children: JSXElement }) => {
  const snapshot = usePageContext().snapshot;

  const ctx = useCreateCtx((ctx) => {
    snapshotAtom(ctx, snapshot);

    if (typeof window !== 'undefined' && import.meta.env.DEV) {
      connectLogger(ctx);
    }
  });

  return <reatomContext.Provider value={ctx}>{props.children}</reatomContext.Provider>
}

const syncPageState = action((ctx, pageCtx: PageContext) => {
  pageState.urlParsed(ctx, pageCtx.urlParsed)
  pageState.isClient(ctx, !!pageCtx.Page)
}, "syncPageState")

const SyncPageCtx = () => {
  const ctx = useCtx();
  const pageCtx = usePageContext();

  createEffect(() => {
    syncPageState(ctx, pageCtx)
  }, [pageCtx]);

  return null;
}

const LayoutContent = (props: { children: JSXElement }) => {
  const pageCtx = usePageContext();
  const isV2 = () => getSiteVersion(pageCtx.urlPathname) === "v2";

  return (
    <main>
      <Toaster />
      <Header />
      <VersionSwitcher />
      <WeatherLayerRoot />
      <AssetPicker />
      <SyncPageCtx />
      {isV2() ? (
        <ArtParallaxPage>
          {props.children}
        </ArtParallaxPage>
      ) : (
        <div id="page-content">
          {props.children}
        </div>
      )}
      <LayoutSettings />
      <Footer />
    </main>
  )
}

export default function LayoutDefault(props: { children: JSXElement }) {
  return (
    <div id="page-container">
      <ReatomProvider>
        <LayoutContent>
          {props.children}
        </LayoutContent>
      </ReatomProvider>
    </div>
  );
}
