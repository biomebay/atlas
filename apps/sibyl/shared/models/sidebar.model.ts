import { action, atom } from '@reatom/framework';
import { withAssign } from '@reatom/primitives';

export const $sidebarOpen = atom(false, 'sidebar.open').pipe(
  withAssign((_, name) => ({
    open: action((ctx) => {
      $sidebarOpen(ctx, true);
    }, `${name}.open`),
    close: action((ctx) => {
      $sidebarOpen(ctx, false);
    }, `${name}.close`),
    toggle: action((ctx) => {
      $sidebarOpen(ctx, !ctx.get($sidebarOpen));
    }, `${name}.toggle`),
  })),
);

export const $openSections = atom<Record<string, boolean>>({}, 'sidebar.sections').pipe(
  withAssign((_, name) => ({
    toggle: action((ctx, key: string, fallback: boolean) => {
      const current = ctx.get($openSections);
      $openSections(ctx, { ...current, [key]: !(current[key] ?? fallback) });
    }, `${name}.toggle`),
  })),
);

export const $openServers = atom<Record<string, boolean>>({}, 'sidebar.servers').pipe(
  withAssign((_, name) => ({
    toggle: action((ctx, key: string, fallback: boolean) => {
      const current = ctx.get($openServers);
      $openServers(ctx, { ...current, [key]: !(current[key] ?? fallback) });
    }, `${name}.toggle`),
  })),
);
