import { describe, expect, it } from "vitest"
import { formatLastSeen, lastSeenKind, type LastSeenMessages } from "./last-seen"

const NOW = Date.parse("2026-11-20T12:00:00Z")
const DAY = 24 * 60 * 60 * 1000

const ago = (ms: number) => new Date(NOW - ms).toISOString()

const ru: LastSeenMessages = {
  prefix: (when) => `был ${when}`,
  never: "никогда не заходил",
  justNow: "был только что",
  month: "был месяц назад",
  longAgo: "был давно",
}

const en: LastSeenMessages = {
  prefix: (when) => `last seen ${when}`,
  never: "never played",
  justNow: "just now",
  month: "a month ago",
  longAgo: "long ago",
}

describe("lastSeenKind", () => {
  it("treats missing and invalid timestamps as never and future ones as just now", () => {
    expect(lastSeenKind(null, NOW)).toEqual({ kind: "never" })
    expect(lastSeenKind(undefined, NOW)).toEqual({ kind: "never" })
    expect(lastSeenKind("not-a-date", NOW)).toEqual({ kind: "never" })
    expect(lastSeenKind(ago(-60_000), NOW)).toEqual({ kind: "just-now" })
  })

  it("buckets minutes and hours", () => {
    expect(lastSeenKind(ago(30_000), NOW)).toEqual({ kind: "just-now" })
    expect(lastSeenKind(ago(5 * 60_000), NOW)).toEqual({ kind: "relative", amount: 5, unit: "minute" })
    expect(lastSeenKind(ago(59 * 60_000 + 59_000), NOW)).toEqual({ kind: "relative", amount: 59, unit: "minute" })
    expect(lastSeenKind(ago(60 * 60_000), NOW)).toEqual({ kind: "relative", amount: 1, unit: "hour" })
    expect(lastSeenKind(ago(5 * 60 * 60_000), NOW)).toEqual({ kind: "relative", amount: 5, unit: "hour" })
    expect(lastSeenKind(ago(23 * 60 * 60_000 + 59 * 60_000), NOW)).toEqual({ kind: "relative", amount: 23, unit: "hour" })
  })

  it("buckets days, the month slot, the date slot and long ago", () => {
    expect(lastSeenKind(ago(DAY), NOW)).toEqual({ kind: "relative", amount: 1, unit: "day" })
    expect(lastSeenKind(ago(5 * DAY), NOW)).toEqual({ kind: "relative", amount: 5, unit: "day" })
    expect(lastSeenKind(ago(29 * DAY + 23 * 60 * 60_000), NOW)).toEqual({ kind: "relative", amount: 29, unit: "day" })
    expect(lastSeenKind(ago(30 * DAY), NOW)).toEqual({ kind: "month" })
    expect(lastSeenKind(ago(59 * DAY), NOW)).toEqual({ kind: "month" })
    expect(lastSeenKind(ago(60 * DAY), NOW)).toMatchObject({ kind: "date" })
    expect(lastSeenKind(ago(89 * DAY), NOW)).toMatchObject({ kind: "date" })
    expect(lastSeenKind(ago(90 * DAY), NOW)).toEqual({ kind: "long-ago" })
  })
})

describe("formatLastSeen", () => {
  it("formats Russian and English buckets", () => {
    expect(formatLastSeen(null, "ru", NOW, ru)).toBe("никогда не заходил")
    expect(formatLastSeen(null, "en", NOW, en)).toBe("never played")
    expect(formatLastSeen(ago(30_000), "ru", NOW, ru)).toBe("был только что")
    expect(formatLastSeen(ago(30_000), "en", NOW, en)).toBe("just now")
    expect(formatLastSeen(ago(5 * 60_000), "ru", NOW, ru)).toBe("был 5 минут назад")
    expect(formatLastSeen(ago(5 * 60_000), "en", NOW, en)).toBe("last seen 5 minutes ago")
    expect(formatLastSeen(ago(5 * DAY), "ru", NOW, ru)).toBe("был 5 дней назад")
    expect(formatLastSeen(ago(5 * DAY), "en", NOW, en)).toBe("last seen 5 days ago")
    expect(formatLastSeen(ago(30 * DAY), "ru", NOW, ru)).toBe("был месяц назад")
    expect(formatLastSeen(ago(30 * DAY), "en", NOW, en)).toBe("a month ago")
    expect(formatLastSeen(ago(90 * DAY), "ru", NOW, ru)).toBe("был давно")
    expect(formatLastSeen(ago(90 * DAY), "en", NOW, en)).toBe("long ago")
  })

  it("prints the local date for the 60-89 day bucket", () => {
    const iso = ago(68 * DAY)
    const date = new Date(iso)
    const ruDate = new Intl.DateTimeFormat("ru", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date)
    const enDate = new Intl.DateTimeFormat("en", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date)

    expect(formatLastSeen(iso, "ru", NOW, ru)).toBe(`был ${ruDate}`)
    expect(formatLastSeen(iso, "en", NOW, en)).toBe(`last seen ${enDate}`)
  })
})
