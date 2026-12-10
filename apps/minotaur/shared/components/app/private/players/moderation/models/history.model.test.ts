import { createCtx } from "@reatom/framework"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock("@/shared/lib/client-wrapper", () => ({
  client: { get, raw: { get } },
}))
vi.mock("@/shared/models/shared.model", async () => {
  const { atom } = await import("@reatom/framework")

  return {
    createViewerModel: () => ({
      Component: () => null,
      inViewAtom: atom(false, "history.test.inView"),
    }),
  }
})
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import {
  history, historyAutoLoad, historyCanAutoLoadAtom, historyDataAtom,
  historyInView, historyMetaAtom, historyState, type HistoryItem,
} from "./history.model"

const item = (id: number, overrides: Partial<HistoryItem> = {}): HistoryItem => ({
  id,
  created_at: new Date(Date.UTC(2026, 0, 1, 0, 0, id)).toISOString(),
  event: `event-${id}`,
  initiator: "admin",
  metadata: {},
  severity: "info",
  source: "panel",
  ...overrides,
})

const ids = (ctx: ReturnType<typeof createCtx>) => ctx.get(historyDataAtom).map((row) => row.id)

const reset = (ctx: ReturnType<typeof createCtx>) => {
  historyDataAtom(ctx, [])
  historyMetaAtom(ctx, null)
  historyInView(ctx, false)
  historyState.paused(ctx, false)
  historyState.pending(ctx, [])
  historyState.freshIds(ctx, new Set())
  historyState.expanded(ctx, new Set())
  historyState.queue(ctx, [])
  historyState.flushScheduled(ctx, false)
}

beforeEach(() => {
  get.mockReset()
  vi.useRealTimers()
})

describe("history pagination", () => {
  it("appends the older page after the loaded rows", async () => {
    const ctx = createCtx()
    reset(ctx)
    historyDataAtom(ctx, [item(2), item(1)])
    historyMetaAtom(ctx, { hasNextPage: true, endCursor: "cursor-1" })
    get.mockResolvedValue({
      data: [item(2), item(0)],
      meta: { hasNextPage: false },
    })

    await history.loadMore(ctx)

    expect(ids(ctx)).toEqual([2, 1, 0])
    expect(ctx.get(historyMetaAtom)).toEqual({ hasNextPage: false })
  })

  it("keeps live events that arrived while the first page was loading", async () => {
    const ctx = createCtx()
    reset(ctx)
    historyDataAtom(ctx, [item(3)])
    get.mockResolvedValue({
      data: [item(2), item(1)],
      meta: { hasNextPage: false },
    })

    await history.fetch(ctx)

    expect(ids(ctx)).toEqual([3, 2, 1])
  })

  it("does not request a page without a cursor", async () => {
    const ctx = createCtx()
    reset(ctx)
    historyMetaAtom(ctx, { hasNextPage: true })

    await history.loadMore(ctx)

    expect(get).not.toHaveBeenCalled()
  })

  it("allows auto-load only with a cursor", () => {
    const ctx = createCtx()
    reset(ctx)
    historyInView(ctx, true)

    historyMetaAtom(ctx, { hasNextPage: true })
    expect(ctx.get(historyCanAutoLoadAtom)).toBe(false)

    historyMetaAtom(ctx, { hasNextPage: true, endCursor: "cursor-1" })
    expect(ctx.get(historyCanAutoLoadAtom)).toBe(true)
  })

  it("does not call the API from auto-load without a cursor", async () => {
    const ctx = createCtx()
    reset(ctx)
    historyInView(ctx, true)
    historyMetaAtom(ctx, { hasNextPage: true })

    historyAutoLoad(ctx)
    await Promise.resolve()

    expect(get).not.toHaveBeenCalled()
  })
})

describe("live history events", () => {
  it("coalesces a burst into one newest-first update", () => {
    vi.useFakeTimers()
    const ctx = createCtx()
    reset(ctx)

    history.push(ctx, item(1))
    history.push(ctx, item(2))
    history.push(ctx, item(3))

    expect(ids(ctx)).toEqual([])

    vi.advanceTimersByTime(200)

    expect(ids(ctx)).toEqual([3, 2, 1])
    expect([...ctx.get(historyState.freshIds)].sort()).toEqual([1, 2, 3])

    vi.advanceTimersByTime(2500)
    expect(ctx.get(historyState.freshIds).size).toBe(0)
  })

  it("dedupes an event already present in the table", () => {
    vi.useFakeTimers()
    const ctx = createCtx()
    reset(ctx)
    historyDataAtom(ctx, [item(1)])

    history.push(ctx, item(1))
    vi.advanceTimersByTime(200)

    expect(ids(ctx)).toEqual([1])
  })

  it("buffers events while paused and merges them on resume", () => {
    vi.useFakeTimers()
    const ctx = createCtx()
    reset(ctx)
    historyState.paused(ctx, true)

    history.push(ctx, item(1))
    vi.advanceTimersByTime(200)

    expect(ids(ctx)).toEqual([])
    expect(ctx.get(historyState.pending).map((row) => row.id)).toEqual([1])

    history.setPaused(ctx, false)

    expect(ids(ctx)).toEqual([1])
    expect(ctx.get(historyState.pending)).toEqual([])
  })

  it("drops the buffered events on refetch", () => {
    vi.useFakeTimers()
    const ctx = createCtx()
    reset(ctx)
    historyDataAtom(ctx, [item(1)])

    history.push(ctx, item(2))
    history.refetchAll(ctx)

    expect(ctx.get(historyState.queue)).toEqual([])
    expect(ids(ctx)).toEqual([])
  })
})
