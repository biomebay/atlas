import { isError } from "@/shared/lib/utils";
import { action, atom, type Ctx, isDeepEqual, onConnect, withAssign } from "@reatom/framework"
import { updateFromSource } from "@reatom/url"
import { toast } from "sonner";
import { applyPanelHistory, panelHref, parsePanelState } from "./panel-history";
import { translate } from "@/shared/locales/helpers"
import { panelManifestState } from "./panel-manifest.model"

const FALLBACK_PARENTS = ["news", "banner", "event", "dictionaries", "lands", "api", "task"] as const
const TYPES = ["create", "edit", "view"] as const;

export type ActionParent = typeof FALLBACK_PARENTS[number]
export type ActionType = typeof TYPES[number]

export const isActionParent = (value: string): value is ActionParent =>
  (FALLBACK_PARENTS as readonly string[]).includes(value)

/** Panel route; section and mode are query params. */
export const PANEL_PATH = "/private"

/** Pre-hydration fallback; the manifest is the source of truth once loaded. */
const FALLBACK_PATHS: Record<ActionParent, string> = {
  news: "/private/content",
  banner: "/private/content",
  event: "/private/content",
  lands: "/private/content",
  task: "/private/content",
  dictionaries: PANEL_PATH,
  api: "/private/api-keys",
}

const manifestParents = (ctx: Ctx): ActionParent[] => {
  const parents = (ctx.get(panelManifestState)?.sections ?? [])
    .map((section) => section.parent)
    .filter(isActionParent)

  return parents.length > 0 ? parents : [...FALLBACK_PARENTS]
}

const pathForParent = (ctx: Ctx, parent: ActionParent): string =>
  ctx.get(panelManifestState)?.sections.find((section) => section.parent === parent)?.path
  ?? FALLBACK_PATHS[parent]

const initialSearch = typeof window !== "undefined" ? window.location.search : ""
const INITIAL = parsePanelState(initialSearch, FALLBACK_PARENTS)

/** Local state is the source of truth; the URL is a mirror. */
export const actionsState = atom(null, "actionsState").pipe(
  withAssign((_, name) => ({
    parent: atom<ActionParent | null>(INITIAL.parent as ActionParent | null, `${name}.parent`),
    type: atom<ActionType>(INITIAL.mode, `${name}.type`),
    target: atom<string | null>(INITIAL.target, `${name}.target`),
  }))
)

onConnect(actionsState.parent, (ctx) => {
  if (typeof window === "undefined") return

  const sync = () => {
    const next = parsePanelState(window.location.search, manifestParents(ctx))
    actionsState.parent(ctx, next.parent as ActionParent | null)
    actionsState.type(ctx, next.mode)
    actionsState.target(ctx, next.target)
  }

  sync()
  window.addEventListener("popstate", sync)
  return () => window.removeEventListener("popstate", sync)
})

export type ConfigLinkParams = {
  parent: ActionParent, type: ActionType, target?: string | number | null, path?: string
}

export const configLink = ({ parent, type, target, path }: ConfigLinkParams): string => {
  const targetValue = target === null || target === undefined ? "" : String(target).trim()

  return panelHref(path ?? FALLBACK_PATHS[parent], {
    parent,
    mode: type,
    target: type === "edit" && targetValue ? targetValue : null,
  })
}

/** Keep the section in view. */
const scrollToSection = (parent: ActionParent | null) => {
  if (!parent || typeof document === "undefined") return

  document
    .querySelector(`[data-config-section="${parent}"]`)
    ?.scrollIntoView({ behavior: "smooth", block: "start" })
}

const syncPanelState = (
  ctx: Parameters<typeof actionsState.parent>[0],
  state: { parent: ActionParent | null, type: ActionType, target: string | null },
) => {
  actionsState.parent(ctx, state.parent)
  actionsState.type(ctx, state.type)
  actionsState.target(ctx, state.target)
}

const writePanelUrl = (
  ctx: Parameters<typeof actionsState.parent>[0],
  pathname: string,
  state: { parent: ActionParent | null, mode: ActionType, target: string | null },
  replace = false,
) => {
  if (typeof window === "undefined") return

  const href = new URL(panelHref(pathname, state), window.location.origin)
  applyPanelHistory(pathname, state, replace)
  // Sync the URL atom without a second history write.
  updateFromSource(ctx, href)
}

export const actions = atom(null, "actions").pipe(
  withAssign((_, name) => ({
    open: action((ctx, params: ConfigLinkParams) => {
      const targetValue = params.target === null || params.target === undefined
        ? null
        : String(params.target).trim() || null
      const state = {
        parent: params.parent,
        type: params.type,
        target: params.type === "edit" ? targetValue : null,
      }

      syncPanelState(ctx, state)
      writePanelUrl(ctx, pathForParent(ctx, params.parent), {
        parent: state.parent,
        mode: state.type,
        target: state.target,
      })

      if (typeof requestAnimationFrame !== "undefined") {
        requestAnimationFrame(() => scrollToSection(params.parent))
      }
    }, `${name}.open`),
    goBack: action((ctx) => {
      const parent = ctx.get(actionsState.parent)
      const state = { parent, type: "view" as const, target: null }

      syncPanelState(ctx, state)
      if (typeof window !== "undefined") {
        writePanelUrl(ctx, window.location.pathname, {
          parent,
          mode: "view",
          target: null,
        }, true)
      }
      scrollToSection(parent)
    }, `${name}.goBack`),
  }))
)

export const getSelectedParentAtom = (parent: ActionParent) => atom((ctx) => ctx.spy(actionsState.parent) === parent)

export const getIsSelectedActionAtom = (targetParent: ActionParent, targetType: ActionType) => atom((ctx) =>
  (ctx.spy(actionsState.parent) === targetParent) && (ctx.spy(actionsState.type) === targetType)
)

const ERRORS_MAP: Record<string, string> = {
  "RESTRICTED_BY_ROLE": translate["panel.the-action-is-unavailable-because-of-the-role-po"](),
  "NULL": translate["panel.an-error-occurred"]()
}

export function notifyAboutRestrictRole(e: unknown, { withToast = true } = {}) {
  if (!isError(e)) return;

  if (e.message) {
    const message = ERRORS_MAP[e.message] ?? ERRORS_MAP["NULL"]

    if (withToast) {
      toast.error(message, {
        description: import.meta.env.DEV ? e.message : undefined
      })
    } else {
      console.error(message)
    }
  }
}

export const compareChanges = (actual: Record<string, unknown>, old: Record<string, unknown>) => {
  return Object.keys(actual).some((key) => {
    const value = actual[key]
    let oldValue = old[key]

    const hasInput =
      value === null || value === undefined
        ? false
        : typeof value === 'string'
          ? value.trim().length > 0
          : Boolean(value)

    let unchanged = false

    if (typeof value === 'string' && typeof oldValue === 'string') {
      unchanged = value === oldValue
    } else if (value && oldValue) {
      unchanged = isDeepEqual(value, oldValue)
    } else {
      unchanged = value === oldValue
    }

    return hasInput && !unchanged
  })
}

export const collectChanges = (actual: Record<string, any>, old: Record<string, any>) => {
  const changes: Record<string, any> = {}

  for (const key of Object.keys(actual)) {
    const value = actual[key]
    const oldValue = old[key]

    const isDifferent =
      typeof value === 'object' && value !== null && oldValue !== null
        ? !isDeepEqual(value, oldValue)
        : value !== oldValue

    const hasInput =
      value !== null && value !== undefined &&
      (typeof value !== 'string' || value.trim().length > 0)

    if (hasInput && isDifferent) changes[key] = value
  }

  return changes
}
