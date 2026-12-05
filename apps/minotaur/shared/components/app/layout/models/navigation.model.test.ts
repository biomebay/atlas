import { createCtx } from "@reatom/framework"
import { describe, expect, it, vi } from "vitest"

vi.mock("@/shared/lib/client-wrapper", () => ({
  client: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}))
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }))
vi.mock("../../auth/models/logout.model", () => ({
  logout: { withConfirm: vi.fn(), exec: { statusesAtom: { isPending: false } } },
}))

import { createHeaderLinks, createMenuActions, headerUserMenuIsOpenAtom } from "./navigation.model"
import { settingsState } from "../../settings/models/settings.model"

describe("settings menu action", () => {
  it("closes the mobile user menu before opening settings", () => {
    const ctx = createCtx()
    const action = createMenuActions()[0]

    headerUserMenuIsOpenAtom(ctx, true)
    action.cb(ctx)

    expect(ctx.get(headerUserMenuIsOpenAtom)).toBe(false)
    expect(ctx.get(settingsState.isOpen)).toBe(true)
  })
})

describe("ranks navigation", () => {
  it("shows the ranks link only for authorized players", () => {
    expect(createHeaderLinks(false).some((link) => link.href === "/ranks")).toBe(false)
    expect(createHeaderLinks(true).some((link) => link.href === "/ranks")).toBe(true)
  })
})
