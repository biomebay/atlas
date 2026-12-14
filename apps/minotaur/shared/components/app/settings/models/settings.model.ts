import { type Action, action, atom, reatomAsync, spawn } from "@reatom/framework"
import { withAssign } from "@reatom/framework"
import { isDeepEqual, sleep, withInit, withReset } from "@reatom/framework"
import { type ReactNode } from "react"
import { logout } from "../../auth/models/logout.model"
import { withUndo } from '@reatom/undo'
import { appState } from "@/shared/models/app/index.model"
import { DIALOG_DELAY } from "@/shared/consts/index"
import { isEmpty } from "@/shared/lib/utils"
import { translate } from "@/shared/locales/helpers"

export type SettingsNavigationNode = {
  title: string,
  value: string,
  as?: "link" | "button",
  cb?: Action<[], void>
}
export type SettingsNavigation = {
  title?: string,
  nodes: Array<SettingsNavigationNode>
}

export type SettingsSectionItem = {
  title: string,
  description: string,
  children: ReactNode
}

const getSettings = (): Record<string, SettingsNavigation> => ({
  main: {
    title: translate["settings.main"](),
    nodes: [
      { title: translate["settings.account.title"](), value: "account" },
      { title: translate["settings.security.title"](), value: "security" },
      { title: translate["settings.devices.title"](), value: "devices" },
      // Temporarily disabled: social connections are not exposed yet.
      // { title: translate["settings.connections.title"](), value: "connections" },
      { title: translate["settings.store.title"](), value: "store" }
    ]
  },
  app: {
    title: translate["settings.app"](),
    nodes: [
      { title: translate["settings.appearance.title"](), value: "appearance" },
      { title: translate["settings.language.title"](), value: "language" }
    ]
  },
  account: {
    nodes: [
      { title: translate["settings.logout.title"](), value: "logout", as: "button", cb: logout.withConfirm }
    ]
  }
})

type SettingsStateTarget = {
  parent: string,
  child: string | null
}

const targetInitial = { parent: "main" as const, child: null };

const getFallbackSection = action((ctx): SettingsStateTarget => {
  const data = ctx.get(settingsState.data);
  if (!data || isEmpty(data)) return targetInitial;

  const [parent, child] = Object.entries(data)[0];

  if (!child?.nodes || !child.nodes[0]) {
    throw new Error("No fallback section found")
  }

  const childNode = child.nodes[0];

  return {
    parent: parent,
    child: childNode.value
  }
})

export const settingsState = atom(null, "settingsState").pipe(
  withAssign((_, name) => ({
    data: atom(getSettings(), `${name}.data`),
    isOpen: atom(false, `${name}.isOpen`),
    agePrompt: atom(false, `${name}.agePrompt`),
    direction: atom<"forward" | "back" | null>(null, `${name}.direction`).pipe(withReset()),
    historyDepth: atom(0, `${name}.historyDepth`).pipe(withReset()),
    suppressHistory: atom(false, `${name}.suppressHistory`).pipe(withReset()),
    cleanup: atom<{ cb: () => void } | null>(null).pipe(withReset()),
    target: atom<SettingsStateTarget>(targetInitial, `${name}.target`).pipe(
      withUndo({ length: 100 }),
      withReset(),
      withInit((ctx) => {
        const isMobile = ctx.get(appState.current.isMobile);

        if (isMobile) {
          return { parent: "main" as const, child: null }
        }

        return getFallbackSection(ctx)
      })
    )
  }))
)
settingsState.isOpen.onChange((ctx, state) =>
  spawn(ctx, (spawnCtx) => state ? settings.open(spawnCtx) : settings.close(spawnCtx))
)

export const settingsNavigationListAtom = atom((ctx) => Object.entries(ctx.spy(settingsState.data)), `settingsNavigationList`);

export const settings = atom(null, "settings").pipe(
  withAssign((_, name) => ({
    navigate: action((ctx, parent: string, child: string) => {
      settingsState.direction(ctx, "forward");
      settingsState.target(ctx, { parent, child });

      const depth = ctx.get(settingsState.historyDepth);
      if (depth > 0) {
        window.history.pushState({ settings: true }, "");
        settingsState.historyDepth(ctx, depth + 1);
      }
    }, `${name}.navigate`),
    open: action((ctx) => {
      ctx.get(settingsState.cleanup)?.cb?.();
      settingsState.cleanup.reset(ctx);
      settingsState.direction.reset(ctx);
      settingsState.suppressHistory.reset(ctx);
      settingsState.isOpen(ctx, true);
      settingsState.target.clearHistory(ctx);

      window.history.pushState({ settings: true }, "");
      settingsState.historyDepth(ctx, 1);

      const handler = () => settings.historyBack(ctx);
      window.addEventListener("popstate", handler);
      settingsState.cleanup(ctx, {
        cb: () => window.removeEventListener("popstate", handler),
      });
    }, `${name}.open`),
    openAt: action((ctx, parent: string, child: string) => {
      settingsState.agePrompt(ctx, false)
      settingsState.target(ctx, { parent, child })
      settings.open(ctx)
    }, `${name}.openAt`),
    openAgeSettings: action((ctx) => {
      settingsState.agePrompt(ctx, true)
      settingsState.target(ctx, { parent: "main", child: "account" })
      settings.open(ctx)
    }, `${name}.openAgeSettings`),
    close: reatomAsync(async (ctx) => {
      settingsState.isOpen(ctx, false);

      const depth = ctx.get(settingsState.historyDepth);
      if (depth > 0) {
        settingsState.suppressHistory(ctx, true);
        settingsState.historyDepth(ctx, 0);
        window.history.go(-depth);
      }

      await ctx.schedule(() => sleep(DIALOG_DELAY));

      const currValue = ctx.get(settingsState.isOpen);

      if (!currValue) {
        const cleanup = ctx.get(settingsState.cleanup)?.cb;

        cleanup?.();
        settingsState.agePrompt(ctx, false);
        settingsState.target.reset(ctx);
        settingsState.direction.reset(ctx);
        settingsState.suppressHistory.reset(ctx);
        settingsState.cleanup.reset(ctx);
      }
    }, `${name}.close`),
    back: action((ctx) => {
      if (ctx.get(settingsState.historyDepth) > 0) {
        window.history.back();
        return;
      }

      settingsState.direction(ctx, "back");
      settingsState.target.undo(ctx);

      if (!ctx.get(settingsState.target.isUndoAtom)) {
        settingsState.isOpen(ctx, false);
      }
    }, `${name}.back`),
    historyBack: action((ctx) => {
      if (ctx.get(settingsState.suppressHistory) || !ctx.get(settingsState.isOpen)) return;

      const depth = ctx.get(settingsState.historyDepth);
      if (depth <= 0) return;

      settingsState.direction(ctx, "back");
      settingsState.target.undo(ctx);

      const nextDepth = depth - 1;
      settingsState.historyDepth(ctx, nextDepth);

      if (nextDepth === 0) {
        settingsState.isOpen(ctx, false);
      }
    }, `${name}.historyBack`),
  }))
)

export const settingsNavigationItemIsActiveAtom = (parent: string, child: string) => atom((ctx) =>
  isDeepEqual(
    ctx.spy(settingsState.target), { parent, child }
  )
)
