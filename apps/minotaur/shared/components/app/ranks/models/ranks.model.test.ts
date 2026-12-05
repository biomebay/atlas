import { createCtx } from "@reatom/framework"
import { describe, expect, it, vi } from "vitest"

vi.mock("@/shared/lib/client-wrapper", () => ({
  client: { get: vi.fn() },
}))

import {
  currentRankAtom, isGrandfathered, isUnauthorizedAtom, nextRankAtom,
  progressPercentAtom, rankProgress, ranksFetch, remainingSecondsAtom,
  type Rank, type RanksPayload,
} from "./ranks.model"

const rank = (key: string, hours: number, earned: boolean, grantedAt: string | null = null): Rank => ({
  key,
  title: key,
  playtimeSeconds: hours * 3600,
  earned,
  grantedAt,
})

const payload = (
  playtimeHours: number,
  ranks: Rank[],
  next: Rank | null,
): RanksPayload => ({
  playtimeSeconds: playtimeHours * 3600,
  ranks,
  next,
})

const data = (ctx: ReturnType<typeof createCtx>, value: RanksPayload) => {
  ranksFetch.dataAtom(ctx, value)
}

describe("rankProgress", () => {
  it("floors the percentage and clamps it", () => {
    expect(rankProgress(10 * 3600, 25 * 3600)).toBe(40)
    expect(rankProgress(30 * 3600, 25 * 3600)).toBe(100)
    expect(rankProgress(-1, 25 * 3600)).toBe(0)
    expect(rankProgress(10, 0)).toBe(100)
  })
})

describe("isGrandfathered", () => {
  it("requires a grant date and playtime below the threshold", () => {
    expect(isGrandfathered(rank("loyal", 75, true, "2025-01-01T00:00:00.000Z"), 10 * 3600)).toBe(true)
    expect(isGrandfathered(rank("loyal", 75, true, null), 10 * 3600)).toBe(false)
    expect(isGrandfathered(rank("loyal", 75, true, "2025-01-01T00:00:00.000Z"), 80 * 3600)).toBe(false)
  })
})

describe("rank progress atoms", () => {
  it("takes the last earned rank regardless of the response order", () => {
    const ctx = createCtx()
    data(ctx, payload(34.5, [
      rank("arkhont", 200, false),
      rank("authentic", 25, true),
      rank("loyal", 75, false),
    ], rank("loyal", 75, false)))

    expect(ctx.get(currentRankAtom)?.key).toBe("authentic")
    expect(ctx.get(nextRankAtom)?.key).toBe("loyal")
    expect(ctx.get(progressPercentAtom)).toBe(46)
    expect(ctx.get(remainingSecondsAtom)).toBe(Math.round(40.5 * 3600))
  })

  it("starts from the first rank when nothing is earned", () => {
    const ctx = createCtx()
    const first = rank("authentic", 25, false)
    data(ctx, payload(0, [first, rank("loyal", 75, false), rank("arkhont", 200, false)], first))

    expect(ctx.get(currentRankAtom)).toBeNull()
    expect(ctx.get(nextRankAtom)?.key).toBe("authentic")
    expect(ctx.get(progressPercentAtom)).toBe(0)
  })

  it("reports the maximum rank when everything is earned", () => {
    const ctx = createCtx()
    data(ctx, payload(210, [
      rank("authentic", 25, true),
      rank("loyal", 75, true),
      rank("arkhont", 200, true),
    ], null))

    expect(ctx.get(currentRankAtom)?.key).toBe("arkhont")
    expect(ctx.get(nextRankAtom)).toBeNull()
    expect(ctx.get(progressPercentAtom)).toBe(100)
    expect(ctx.get(remainingSecondsAtom)).toBe(0)
  })

  it("falls back to the first unearned rank when next is missing", () => {
    const ctx = createCtx()
    const loyal = rank("loyal", 75, false)
    data(ctx, payload(30, [
      rank("authentic", 25, true),
      loyal,
      rank("arkhont", 200, false),
    ], null))

    expect(ctx.get(nextRankAtom)?.key).toBe("loyal")
  })

  it("detects an expired session", () => {
    const ctx = createCtx()
    ranksFetch.errorAtom(ctx, new Error("Unauthorized"))

    expect(ctx.get(isUnauthorizedAtom)).toBe(true)
  })
})
