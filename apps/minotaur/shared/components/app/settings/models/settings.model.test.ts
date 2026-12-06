import { createCtx } from "@reatom/framework"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/shared/lib/client-wrapper", () => ({
  client: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}))
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }))
vi.mock("../../auth/models/logout.model", () => ({
  logout: { withConfirm: vi.fn(), exec: { statusesAtom: { isPending: false } } },
}))

import { appState } from "@/shared/models/app/index.model"
import { settings, settingsState } from "./settings.model"

const root = (ctx: ReturnType<typeof createCtx>) => {
  appState.current.isMobile(ctx, true)
  return ctx.get(settingsState.target)
}

beforeEach(() => {
  window.history.replaceState({}, "", "/")
})

afterEach(() => {
  window.history.replaceState({}, "", "/")
})

describe("settings navigation", () => {
  it("opens a section and marks the transition as forward", () => {
    const ctx = createCtx()
    root(ctx)
    settingsState.isOpen(ctx, true)

    settings.navigate(ctx, "main", "account")

    expect(ctx.get(settingsState.target)).toEqual({ parent: "main", child: "account" })
    expect(ctx.get(settingsState.direction)).toBe("forward")
  })

  it("returns to the previous section with a back transition", () => {
    const ctx = createCtx()
    root(ctx)
    settingsState.isOpen(ctx, true)
    settings.navigate(ctx, "main", "account")

    settings.historyBack(ctx)

    expect(ctx.get(settingsState.target)).toEqual({ parent: "main", child: null })
    expect(ctx.get(settingsState.direction)).toBe("back")
  })

  it("closes the drawer when there is nothing to go back to", () => {
    const ctx = createCtx()
    root(ctx)
    settingsState.isOpen(ctx, true)

    settings.historyBack(ctx)

    expect(ctx.get(settingsState.isOpen)).toBe(false)
    expect(ctx.get(settingsState.direction)).toBe("back")
  })
})

describe("settings drawer state", () => {
  it("tracks one history entry per section", () => {
    const ctx = createCtx()
    root(ctx)
    settings.open(ctx)

    expect(ctx.get(settingsState.historyDepth)).toBe(1)

    settings.navigate(ctx, "main", "account")
    expect(ctx.get(settingsState.historyDepth)).toBe(2)

    settings.historyBack(ctx)
    expect(ctx.get(settingsState.historyDepth)).toBe(1)
    expect(ctx.get(settingsState.isOpen)).toBe(true)
  })

  it("resets the transition direction on open", () => {
    const ctx = createCtx()
    root(ctx)
    settingsState.direction(ctx, "back")

    settings.open(ctx)

    expect(ctx.get(settingsState.isOpen)).toBe(true)
    expect(ctx.get(settingsState.direction)).toBeNull()
  })

  it("resets the target and direction after closing", async () => {
    const ctx = createCtx()
    root(ctx)
    settings.open(ctx)
    settings.navigate(ctx, "main", "account")

    await settings.close(ctx)

    expect(ctx.get(settingsState.isOpen)).toBe(false)
    expect(ctx.get(settingsState.direction)).toBeNull()
    expect(ctx.get(settingsState.target)).toEqual({ parent: "main", child: null })
  })
})
