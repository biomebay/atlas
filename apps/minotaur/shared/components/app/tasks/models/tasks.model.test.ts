import { createCtx, type Ctx } from "@reatom/framework"
import { describe, expect, it, vi } from "vitest"

vi.mock("@/shared/lib/client-wrapper", () => ({
  client: { get: vi.fn() },
}))

import {
  tasksFetch, tasksHasAnyAtom, tasksListAtom,
  taskCurrency, taskSearch, taskSort,
  type TaskItem,
} from "./tasks.model"

const task = (id: number, overrides: Partial<TaskItem> = {}) => ({
  id,
  title: `Task ${id}`,
  description: "Description",
  reward_currency: "BELKOIN",
  reward_value: id * 100,
  action_type: "link",
  action_value: "https://example.test",
  expires: null,
  created_at: "2026-12-01T00:00:00.000Z",
  ...overrides,
}) as TaskItem

const seed = (ctx: Ctx, data: TaskItem[]) => {
  tasksFetch.dataAtom(ctx, {
    data,
    meta: { hasNextPage: false, hasPrevPage: false },
  } as never)
}

const reset = (ctx: Ctx) => {
  seed(ctx, [])
  taskSearch(ctx, "")
  taskCurrency(ctx, "ALL")
  taskSort(ctx, "reward")
}

describe("tasks list", () => {
  it("filters by query and currency, then sorts by reward", () => {
    const ctx = createCtx()
    reset(ctx)
    seed(ctx, [
      task(1, { title: "Discord", reward_value: 500, reward_currency: "BELKOIN" }),
      task(2, { title: "Discord bonus", reward_value: 1500, reward_currency: "CHARISM" }),
      task(3, { title: "Profile", reward_value: 900, reward_currency: "BELKOIN" }),
    ])

    taskSearch(ctx, "disc")
    taskCurrency(ctx, "BELKOIN")

    expect(ctx.get(tasksListAtom).map((item) => item.id)).toEqual([1])
  })

  it("sorts by creation date when requested", () => {
    const ctx = createCtx()
    reset(ctx)
    seed(ctx, [
      task(1, { created_at: "2026-12-01T00:00:00.000Z", reward_value: 5000 }),
      task(2, { created_at: "2026-12-05T00:00:00.000Z", reward_value: 100 }),
      task(3, { created_at: "2026-12-03T00:00:00.000Z", reward_value: 900 }),
    ])

    taskSort(ctx, "new")

    expect(ctx.get(tasksListAtom).map((item) => item.id)).toEqual([2, 3, 1])
  })

  it("reports whether the initial payload has any tasks", () => {
    const ctx = createCtx()
    reset(ctx)

    expect(ctx.get(tasksHasAnyAtom)).toBe(false)

    seed(ctx, [task(1)])

    expect(ctx.get(tasksHasAnyAtom)).toBe(true)
  })
})
