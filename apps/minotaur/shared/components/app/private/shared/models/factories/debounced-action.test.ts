import { action, createCtx } from "@reatom/framework"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createDebouncedAction } from "./debounced-action"

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe("createDebouncedAction", () => {
  it("runs only the last call after the delay", () => {
    const calls: string[] = []
    const target = action((_ctx, value: string) => { calls.push(value) }, "test.target")
    const debounced = createDebouncedAction("test.debounce", target, 250)
    const ctx = createCtx()

    debounced.run(ctx, "a")
    debounced.run(ctx, "b")
    expect(calls).toEqual([])

    vi.advanceTimersByTime(250)

    expect(calls).toEqual(["b"])
  })

  it("cancels a pending call", () => {
    const calls: string[] = []
    const target = action((_ctx, value: string) => { calls.push(value) }, "test.target")
    const debounced = createDebouncedAction("test.debounce", target, 250)
    const ctx = createCtx()

    debounced.run(ctx, "a")
    debounced.cancel(ctx)
    vi.advanceTimersByTime(250)

    expect(calls).toEqual([])
    expect(ctx.get(debounced.timerAtom)).toBeNull()
  })
})
