import { createCtx, type Ctx } from "@reatom/framework"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createOptimisticMap } from "./optimistic-map"

type Item = { id: number; enabled: boolean }

const setup = () => {
  const fetchMock = vi.fn<(ctx: Ctx) => Promise<Item[]>>()
  const requestMock = vi.fn<(ctx: Ctx, item: Item, next: boolean) => Promise<Item | undefined>>()
  const onError = vi.fn()
  const map = createOptimisticMap<Item, number>({
    name: "test.map",
    key: (item) => item.id,
    fetch: fetchMock,
    request: requestMock,
    patch: (item, next) => ({ ...item, enabled: next }),
    onError,
  })

  return { map, fetchMock, requestMock, onError }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("createOptimisticMap", () => {
  it("fills the map from the list response", async () => {
    const { map, fetchMock } = setup()
    const ctx = createCtx()
    fetchMock.mockResolvedValue([
      { id: 1, enabled: true },
      { id: 2, enabled: false },
    ])

    await map.fetch(ctx)

    expect(ctx.get(map.itemsAtom)).toEqual([
      { id: 1, enabled: true },
      { id: 2, enabled: false },
    ])
    expect(ctx.get(map.dataAtom).get(1)).toEqual({ id: 1, enabled: true })
  })

  it("applies the value optimistically and keeps the server result", async () => {
    const { map, fetchMock, requestMock } = setup()
    const ctx = createCtx()
    const item = { id: 1, enabled: false }
    fetchMock.mockResolvedValue([item])
    requestMock.mockResolvedValue({ id: 1, enabled: true })

    await map.fetch(ctx)
    const pending = map.update(ctx, item, true)

    expect(ctx.get(map.dataAtom).get(1)?.enabled).toBe(true)
    await pending
    expect(ctx.get(map.dataAtom).get(1)?.enabled).toBe(true)
  })

  it("rolls back when the request fails", async () => {
    const { map, fetchMock, requestMock, onError } = setup()
    const ctx = createCtx()
    const item = { id: 1, enabled: false }
    fetchMock.mockResolvedValue([item])
    requestMock.mockRejectedValue(new Error("nope"))

    await map.fetch(ctx)
    await map.update(ctx, item, true)

    expect(ctx.get(map.dataAtom).get(1)?.enabled).toBe(false)
    expect(onError).toHaveBeenCalledWith(expect.anything(), expect.any(Error), true)
  })

  it("tracks a pending flag per key", async () => {
    const { map, fetchMock, requestMock } = setup()
    const ctx = createCtx()
    const item = { id: 1, enabled: false }
    fetchMock.mockResolvedValue([item])
    let resolve!: (value: Item) => void
    requestMock.mockReturnValue(new Promise<Item>((done) => { resolve = done }))

    await map.fetch(ctx)
    const pending = map.update(ctx, item, true)

    expect(ctx.get(map.isPending(1))).toBe(true)
    resolve({ id: 1, enabled: true })
    await pending
    expect(ctx.get(map.isPending(1))).toBe(false)
  })
})
