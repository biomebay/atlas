export type PanelHistoryMode = "view" | "create" | "edit"

export type PanelHistoryState = {
  parent: string | null
  mode: PanelHistoryMode
  target: string | null
}

const MODES: PanelHistoryMode[] = ["view", "create", "edit"]

/** Reads the canonical panel state from a query string (`?tab=...&type=...`). */
export function parsePanelState(
  search: string,
  parents: readonly string[],
): PanelHistoryState {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search)
  const tab = params.get("tab")
  const type = params.get("type")
  const mode = MODES.includes(type as PanelHistoryMode) ? type as PanelHistoryMode : "view"
  const target = params.get("target")?.trim() ?? ""
  // A view tab is navigation, not an open action; only create/edit own a parent.
  const parent = params.get("parent") ?? (mode === "view" ? null : tab)

  return {
    parent: parent && parents.includes(parent) ? parent : null,
    mode,
    target: target || null,
  }
}

/** Canonical query string: defaults are omitted, `target` only for edit. */
export function panelSearch(state: PanelHistoryState): string {
  const params = new URLSearchParams()

  if (state.parent) params.set("tab", state.parent)
  if (state.mode !== "view") params.set("type", state.mode)
  if (state.mode === "edit" && state.target) params.set("target", state.target)

  const search = params.toString()
  return search ? `?${search}` : ""
}

export function panelHref(pathname: string, state: PanelHistoryState): string {
  return `${pathname}${panelSearch(state)}`
}

/** Mirrors state into the address bar without touching the router. */
export function applyPanelHistory(
  pathname: string,
  state: PanelHistoryState,
  replace = false,
): void {
  if (typeof window === "undefined") return

  const href = panelHref(pathname, state)
  if (replace) window.history.replaceState(null, "", href)
  else window.history.pushState(null, "", href)
}
