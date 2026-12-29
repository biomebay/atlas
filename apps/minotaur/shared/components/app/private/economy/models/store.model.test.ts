import { createCtx } from "@reatom/framework"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock("@/shared/lib/client-wrapper", () => ({
  client: { get: vi.fn(), raw: { get } },
}))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import {
  createStoreItem,
  createStoreItemBodyAtom,
  createStoreItemState,
  createStoreItemValidationAtom,
  duplicateStoreItem,
  editStoreItem,
  editStoreItemBodyAtom,
  editStoreItemState,
  editStoreItemValidationAtom,
  itemToEditAtom,
  storeState,
} from "./store.model"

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

describe("store compliance admin model", () => {
  it("defaults new items to BELKOIN, no impact and not sellable", () => {
    const ctx = createCtx()
    createStoreItem.resetFull(ctx)
    createStoreItemState.title(ctx, "Prefix")
    createStoreItemState.value(ctx, "prefix_biom")
    createStoreItemState.price(ctx, "2")

    const body = ctx.get(createStoreItemBodyAtom)

    expect(body.currency).toBe("BELKOIN")
    expect(body.gameplay_impact).toBe("none")
    expect(body.sellable_for_fiat).toBe(false)
    expect(ctx.get(createStoreItemValidationAtom).valid).toBe(true)
  })

  it("rejects advantage items outside the kit category", () => {
    const ctx = createCtx()
    createStoreItem.resetFull(ctx)
    createStoreItemState.title(ctx, "Advantage")
    createStoreItemState.value(ctx, "advantage_item")
    createStoreItemState.price(ctx, "2")
    createStoreItemState.gameplayImpact(ctx, "advantage")

    const validation = ctx.get(createStoreItemValidationAtom)

    expect(validation.valid).toBe(false)
    expect(validation.errors).toHaveProperty("gameplay_impact")
  })

  it("accepts a non-sellable advantage kit in admin validation", () => {
    const ctx = createCtx()
    createStoreItem.resetFull(ctx)
    createStoreItemState.title(ctx, "Neutral kit")
    createStoreItemState.value(ctx, "neutral_kit")
    createStoreItemState.price(ctx, "2")
    createStoreItemState.type(ctx, "kit")
    createStoreItemState.gameplayImpact(ctx, "advantage")
    createStoreItemState.sellableForFiat(ctx, false)

    expect(ctx.get(createStoreItemValidationAtom).valid).toBe(true)
  })

  it("rejects a sellable advantage kit in admin validation", () => {
    const ctx = createCtx()
    createStoreItem.resetFull(ctx)
    createStoreItemState.title(ctx, "Kit")
    createStoreItemState.value(ctx, "kit_item")
    createStoreItemState.price(ctx, "2")
    createStoreItemState.type(ctx, "kit")
    createStoreItemState.gameplayImpact(ctx, "advantage")
    createStoreItemState.sellableForFiat(ctx, true)

    const validation = ctx.get(createStoreItemValidationAtom)

    expect(validation.valid).toBe(false)
    expect(validation.errors).toHaveProperty("sellable_for_fiat")
  })

  it("rejects sellable CHARISM items in admin validation", () => {
    const ctx = createCtx()
    createStoreItem.resetFull(ctx)
    createStoreItemState.title(ctx, "Charism item")
    createStoreItemState.value(ctx, "charism_item")
    createStoreItemState.price(ctx, "2")
    createStoreItemState.currency(ctx, "CHARISM")
    createStoreItemState.gameplayImpact(ctx, "cosmetic")
    createStoreItemState.sellableForFiat(ctx, true)

    const validation = ctx.get(createStoreItemValidationAtom)

    expect(validation.valid).toBe(false)
    expect(validation.errors).toHaveProperty("sellable_for_fiat")
  })

  it("allows unchanged legacy hidden advantage rows to remain valid in edit", () => {
    const ctx = createCtx()
    createStoreItem.resetFull(ctx)
    const legacy = {
      id: 2,
      title: "Архонт",
      description: null,
      imageUrl: "/static/arkhont.webp",
      type: "donate",
      value: "arkhont",
      currency: "CHARISM",
      price: 1240,
      content: {},
      command: null,
      refund_cmd: null,
      gameplay_impact: "advantage",
      sellable_for_fiat: false,
    } as const

    itemToEditAtom(ctx, legacy)
    editStoreItem.load(ctx, legacy)

    expect(ctx.get(editStoreItemValidationAtom).valid).toBe(true)
  })

  it("loads compliance fields into the edit body", () => {
    const ctx = createCtx()
    createStoreItem.resetFull(ctx)
    editStoreItem.load(ctx, {
      id: 5,
      title: "Effect",
      description: null,
      imageUrl: "/static/effect.webp",
      type: "event",
      value: "feet_firework",
      currency: "BELKOIN",
      price: 5,
      content: {},
      command: "cmi usermeta {recipient} add feet_firework 1",
      refund_cmd: "cmi usermeta {recipient} remove feet_firework",
      gameplay_impact: "cosmetic",
      sellable_for_fiat: true,
    })

    expect(ctx.get(editStoreItemState.gameplayImpact)).toBe("cosmetic")
    expect(ctx.get(editStoreItemState.sellableForFiat)).toBe(true)
    expect(ctx.get(editStoreItemBodyAtom)).toMatchObject({
      gameplay_impact: "cosmetic",
      sellable_for_fiat: true,
      currency: "BELKOIN",
    })
  })

  it("does not publish a duplicate automatically", async () => {
    const ctx = createCtx()
    createStoreItem.resetFull(ctx)
    get.mockResolvedValue({
      id: 5,
      title: "Effect",
      description: null,
      imageUrl: "/static/effect.webp",
      type: "event",
      value: "feet_firework",
      currency: "BELKOIN",
      price: 5,
      content: {},
      command: "cmi usermeta {recipient} add feet_firework 1",
      refund_cmd: "cmi usermeta {recipient} remove feet_firework",
      gameplay_impact: "cosmetic",
      sellable_for_fiat: true,
    })

    await duplicateStoreItem(ctx, 5)

    expect(ctx.get(createStoreItemState.gameplayImpact)).toBe("cosmetic")
    expect(ctx.get(createStoreItemState.sellableForFiat)).toBe(false)
    expect(get).toHaveBeenCalledWith("/privated/store/item/{id}", { params: { path: { id: 5 } } })
  })
})
