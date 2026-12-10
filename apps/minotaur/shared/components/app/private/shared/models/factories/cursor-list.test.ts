import { atom, createCtx, type Ctx } from "@reatom/framework"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createCursorList, type CursorMeta } from "./cursor-list"

type Item = { id: number }
type Page = { data: Item[]; meta: CursorMeta }

const page = (ids: number[], meta: CursorMeta): Page => ({
  data: ids.map((id) => ({ id })),
  meta,
})

const setup = () => {
  const inViewAtom = atom(false, "test.inView")
  const fetchPage = vi.fn<(ctx: Ctx, cursor?: string) => Promise<Page>>()
  const list = createCursorList<Item, Page>({
    name: "test.cursor",
    fetchPage,
    items: (value) => value.data,
    meta: (value) => value.meta,
    key: (item) => item.id,
    inViewAtom,
  })

  return { list, fetchPage, inViewAtom }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("createCursorList", () => {
  it("loads the first page", async () => {
    const { list, fetchPage } = setup()
    const ctx = createCtx()
    fetchPage.mockResolvedValue(page([2, 1], { hasNextPage: true, endCursor: "c1" }))

    await list.fetch(ctx)

    expect(ctx.get(list.dataAtom).map((item) => item.id)).toEqual([2, 1])
    expect(ctx.get(list.metaAtom)).toEqual({ hasNextPage: true, endCursor: "c1" })
  })

  it("appends the next page and dedupes ids", async () => {
    const { list, fetchPage } = setup()
    const ctx = createCtx()
    fetchPage
      .mockResolvedValueOnce(page([2, 1], { hasNextPage: true, endCursor: "c1" }))
      .mockResolvedValueOnce(page([1, 0], { hasNextPage: false }))

    await list.fetch(ctx)
    await list.loadMore(ctx)

    expect(fetchPage).toHaveBeenLastCalledWith(expect.anything(), "c1")
    expect(ctx.get(list.dataAtom).map((item) => item.id)).toEqual([2, 1, 0])
    expect(ctx.get(list.metaAtom)).toEqual({ hasNextPage: false })
  })

  it("does not request a page without an end cursor", async () => {
    const { list, fetchPage } = setup()
    const ctx = createCtx()
    list.metaAtom(ctx, { hasNextPage: true })

    await list.loadMore(ctx)

    expect(fetchPage).not.toHaveBeenCalled()
  })

  it("gates auto-load on visibility and a cursor", () => {
    const { list, inViewAtom } = setup()
    const ctx = createCtx()

    inViewAtom(ctx, true)
    list.metaAtom(ctx, { hasNextPage: true })
    expect(ctx.get(list.canAutoLoadAtom)).toBe(false)

    list.metaAtom(ctx, { hasNextPage: true, endCursor: "c1" })
    expect(ctx.get(list.canAutoLoadAtom)).toBe(true)

    inViewAtom(ctx, false)
    expect(ctx.get(list.canAutoLoadAtom)).toBe(false)
  })

  it("auto-loads once the sentinel is visible", async () => {
    const { list, fetchPage, inViewAtom } = setup()
    const ctx = createCtx()
    fetchPage
      .mockResolvedValueOnce(page([2], { hasNextPage: true, endCursor: "c1" }))
      .mockResolvedValueOnce(page([1], { hasNextPage: false }))

    await list.fetch(ctx)
    inViewAtom(ctx, true)
    list.autoLoad(ctx)

    await vi.waitFor(() => expect(ctx.get(list.dataAtom).map((item) => item.id)).toEqual([2, 1]))
  })

  it("refresh clears the list before loading the first page", async () => {
    const { list, fetchPage } = setup()
    const ctx = createCtx()
    fetchPage
      .mockResolvedValueOnce(page([2, 1], { hasNextPage: false }))
      .mockResolvedValueOnce(page([3], { hasNextPage: false }))

    await list.fetch(ctx)
    list.refresh(ctx)

    expect(ctx.get(list.dataAtom)).toEqual([])
    await vi.waitFor(() => expect(ctx.get(list.dataAtom).map((item) => item.id)).toEqual([3]))
    expect(fetchPage).toHaveBeenCalledTimes(2)
  })
})
