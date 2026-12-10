import { createCtx } from "@reatom/framework"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock("@/shared/lib/client-wrapper", () => ({
  client: { get: vi.fn(), raw: { get } },
}))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import { storeState } from "./store.model"

const reset = (ctx: ReturnType<typeof createCtx>) => {
  storeState.searchParamTarget(ctx, "view")
  storeState.editId(ctx, null)
}

beforeEach(() => {
  get.mockReset()
  window.history.replaceState(null, "", "/private/store")
})

describe("store panel state", () => {
  it("opens create without a router navigation", () => {
    const ctx = createCtx()
    reset(ctx)

    storeState.openCreate(ctx)

    expect(ctx.get(storeState.searchParamTarget)).toBe("create")
    expect(window.location.pathname).toBe("/private/store")
    expect(window.location.search).toBe("?target=create")
  })

  it("opens edit with the item id and loads it", async () => {
    const ctx = createCtx()
    reset(ctx)
    get.mockResolvedValue({ id: 5, title: "Item" })

    storeState.openEdit(ctx, 5)

    expect(ctx.get(storeState.searchParamTarget)).toBe("edit")
    expect(ctx.get(storeState.editId)).toBe(5)
    expect(window.location.search).toBe("?target=edit&id=5")

    await vi.waitFor(() => expect(get).toHaveBeenCalled())
  })

  it("restores the mode from the URL", async () => {
    const ctx = createCtx()
    reset(ctx)
    get.mockResolvedValue({ id: 9, title: "Item" })
    window.history.replaceState(null, "", "/private/store?target=edit&id=9")

    storeState.syncFromUrl(ctx)

    expect(ctx.get(storeState.searchParamTarget)).toBe("edit")
    expect(ctx.get(storeState.editId)).toBe(9)
    await vi.waitFor(() => expect(get).toHaveBeenCalled())
  })

  it("closes with replace", () => {
    const ctx = createCtx()
    reset(ctx)
    storeState.openCreate(ctx)
    const length = window.history.length

    storeState.close(ctx)

    expect(ctx.get(storeState.searchParamTarget)).toBe("view")
    expect(ctx.get(storeState.editId)).toBeNull()
    expect(window.location.search).toBe("")
    expect(window.history.length).toBe(length)
  })
})
