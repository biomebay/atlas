import { createCtx } from "@reatom/framework"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import { actions, actionsState, configLink } from "./actions.model"
import { panelManifestState } from "./panel-manifest.model"

const reset = (ctx: ReturnType<typeof createCtx>) => {
  actionsState.parent(ctx, null)
  actionsState.type(ctx, "view")
  actionsState.target(ctx, null)
}

beforeEach(() => {
  window.history.replaceState(null, "", "/private/content")
})

describe("panel actions", () => {
  it("opens a create form without a router navigation", () => {
    const ctx = createCtx()
    reset(ctx)

    actions.open(ctx, { parent: "news", type: "create" })

    expect(ctx.get(actionsState.parent)).toBe("news")
    expect(ctx.get(actionsState.type)).toBe("create")
    expect(window.location.pathname).toBe("/private/content")
    expect(window.location.search).toBe("?tab=news&type=create")
  })

  it("keeps the edit target in the state and the URL", () => {
    const ctx = createCtx()
    reset(ctx)

    actions.open(ctx, { parent: "event", type: "edit", target: 12 })

    expect(ctx.get(actionsState.type)).toBe("edit")
    expect(ctx.get(actionsState.target)).toBe("12")
    expect(window.location.search).toBe("?tab=event&type=edit&target=12")
  })

  it("closes the form with a replace, not a new history entry", () => {
    const ctx = createCtx()
    reset(ctx)
    actions.open(ctx, { parent: "news", type: "edit", target: 7 })
    const length = window.history.length

    actions.goBack(ctx)

    expect(ctx.get(actionsState.type)).toBe("view")
    expect(ctx.get(actionsState.target)).toBeNull()
    expect(window.location.search).toBe("?tab=news")
    expect(window.history.length).toBe(length)
  })

  it("builds the same URL for links and state", () => {
    expect(configLink({ parent: "news", type: "edit", target: 12 }))
      .toBe("/private/content?tab=news&type=edit&target=12")
    expect(configLink({ parent: "news", type: "create" }))
      .toBe("/private/content?tab=news&type=create")
  })

  it("uses the manifest path for a section", () => {
    const ctx = createCtx()
    reset(ctx)
    panelManifestState(ctx, {
      sections: [{ parent: "news", path: "/private/custom" }],
    } as never)

    actions.open(ctx, { parent: "news", type: "create" })

    expect(window.location.pathname).toBe("/private/custom")
    expect(window.location.search).toBe("?tab=news&type=create")
  })

  it("accepts an explicit path for a config link", () => {
    expect(configLink({ parent: "news", type: "create", path: "/private/custom" }))
      .toBe("/private/custom?tab=news&type=create")
  })
})
