import { describe, expect, it, beforeEach } from "vitest"
import {
  applyPanelHistory,
  panelHref,
  panelSearch,
  parsePanelState,
  type PanelHistoryState,
} from "./panel-history"

const PARENTS = ["news", "banner", "event", "lands", "task", "api"]

const state = (patch: Partial<PanelHistoryState> = {}): PanelHistoryState => ({
  parent: "news",
  mode: "view",
  target: null,
  ...patch,
})

beforeEach(() => {
  window.history.replaceState(null, "", "/private/content")
})

describe("parsePanelState", () => {
  it("reads the current tab and mode", () => {
    expect(parsePanelState("?tab=news&type=create", PARENTS)).toEqual({
      parent: "news",
      mode: "create",
      target: null,
    })
  })

  it("does not treat a view tab as an open action", () => {
    expect(parsePanelState("?tab=news", PARENTS)).toEqual({
      parent: null,
      mode: "view",
      target: null,
    })
  })

  it("supports the legacy parent key", () => {
    expect(parsePanelState("?parent=event", PARENTS).parent).toBe("event")
  })

  it("drops unknown sections and modes", () => {
    expect(parsePanelState("?tab=nope&type=delete", PARENTS)).toEqual({
      parent: null,
      mode: "view",
      target: null,
    })
  })

  it("trims the edit target", () => {
    expect(parsePanelState("?tab=news&type=edit&target=%2012%20", PARENTS)).toEqual({
      parent: "news",
      mode: "edit",
      target: "12",
    })
  })
})

describe("panelSearch", () => {
  it("omits the default view and the empty target", () => {
    expect(panelSearch(state())).toBe("?tab=news")
  })

  it("keeps create and edit targets", () => {
    expect(panelSearch(state({ mode: "create" }))).toBe("?tab=news&type=create")
    expect(panelSearch(state({ mode: "edit", target: "12" }))).toBe("?tab=news&type=edit&target=12")
  })

  it("builds a full href", () => {
    expect(panelHref("/private/content", state({ mode: "edit", target: "12" })))
      .toBe("/private/content?tab=news&type=edit&target=12")
  })
})

describe("applyPanelHistory", () => {
  it("pushes a new entry without a reload", () => {
    applyPanelHistory("/private/content", state({ mode: "create" }))

    expect(window.location.pathname).toBe("/private/content")
    expect(window.location.search).toBe("?tab=news&type=create")
  })

  it("replaces the current entry when asked", () => {
    const before = window.history.length
    applyPanelHistory("/private/content", state(), true)

    expect(window.location.search).toBe("?tab=news")
    expect(window.history.length).toBe(before)
  })
})
