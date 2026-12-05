import { createCtx } from "@reatom/framework"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock("@/shared/lib/client-wrapper", () => ({
  client: { get },
}))

import {
  RECENT_TARGETS_LIMIT, applySearchParams, clearRecentSearchTargets,
  initSearch, isRecentSearchTarget, pushRecentTarget, recentSearchTargets,
  rememberSearchTarget, searchGroup, searchMore, searchQuery, searchResults,
  selectRecentTargets, syncSearch,
  type RecentSearchTarget,
} from "./search.model"

const target = (uuid: string) => ({ uuid, nickname: uuid, avatar: null })

const hit = (nickname: string) => ({
  nickname,
  uuid: `uuid-${nickname}`,
  group: "default",
  avatar: null,
})

const page = (rows: ReturnType<typeof hit>[], nextCursor: string | null = null) => ({
  data: rows,
  meta: { hasNextPage: Boolean(nextCursor), nextCursor },
})

const firstPage = (nickname: string, nextCursor: string | null = null) =>
  page([hit(nickname)], nextCursor)

const waitForResults = async (ctx: ReturnType<typeof createCtx>, expected: number) => {
  await vi.waitFor(() => expect(ctx.get(searchResults.dataAtom)?.data).toHaveLength(expected))
}

beforeEach(() => {
  localStorage.clear()
  get.mockReset()
})

describe("pushRecentTarget", () => {
  it("moves a repeated target to the front", () => {
    expect(pushRecentTarget([target("b"), target("a")], target("a")))
      .toEqual([target("a"), target("b")])
  })

  it("caps the list", () => {
    const state = Array.from({ length: RECENT_TARGETS_LIMIT }, (_, index) => target(`old-${index}`))

    expect(pushRecentTarget(state, target("new"))).toHaveLength(RECENT_TARGETS_LIMIT)
    expect(pushRecentTarget(state, target("new"))[0]).toEqual(target("new"))
  })
})

describe("isRecentSearchTarget", () => {
  it("drops malformed storage entries", () => {
    expect(isRecentSearchTarget(target("biomebay"))).toBe(true)
    expect(isRecentSearchTarget({ uuid: "biomebay" })).toBe(false)
    expect(isRecentSearchTarget(null)).toBe(false)
  })
})

describe("recentSearchTargets", () => {
  it("remembers clicks newest first", () => {
    const ctx = createCtx()

    rememberSearchTarget(ctx, target("a"))
    rememberSearchTarget(ctx, target("b"))
    rememberSearchTarget(ctx, target("a"))

    expect(ctx.get(recentSearchTargets)).toEqual([target("a"), target("b")])
  })

  it("clears the history", () => {
    const ctx = createCtx()

    rememberSearchTarget(ctx, target("a"))
    clearRecentSearchTargets(ctx)

    expect(ctx.get(recentSearchTargets)).toEqual([])
  })

  it("filters malformed entries before rendering", () => {
    const stored = [target("a"), { uuid: "b" }, null] as unknown as RecentSearchTarget[]

    expect(selectRecentTargets(stored)).toEqual([target("a")])
  })
})

describe("syncSearch", () => {
  it("requests the first page for a valid term", async () => {
    get.mockResolvedValue(firstPage("biome"))
    const ctx = createCtx()
    searchQuery(ctx, "bi")

    syncSearch(ctx)

    await waitForResults(ctx, 1)
    expect(get).toHaveBeenCalledWith("/server/players/search", {
      params: { query: { q: "bi", limit: "20" } },
    })
  })

  it("trims the term and passes the group", async () => {
    get.mockResolvedValue(firstPage("moder"))
    const ctx = createCtx()
    searchQuery(ctx, "  bi  ")
    searchGroup(ctx, "moder")

    syncSearch(ctx)

    await waitForResults(ctx, 1)
    expect(get).toHaveBeenCalledWith("/server/players/search", {
      params: { query: { q: "bi", limit: "20", group: "moder" } },
    })
  })

  it("drops the previous page when the term is too short", () => {
    const ctx = createCtx()
    searchResults.dataAtom(ctx, firstPage("biome") as never)
    searchQuery(ctx, "b")

    syncSearch(ctx)

    expect(ctx.get(searchResults.dataAtom)).toBeNull()
    expect(get).not.toHaveBeenCalled()
  })

  it("only sends the last of two rapid terms", async () => {
    get.mockResolvedValue(firstPage("biome"))
    const ctx = createCtx()

    searchQuery(ctx, "bi")
    syncSearch(ctx)
    searchQuery(ctx, "bio")
    syncSearch(ctx)

    await waitForResults(ctx, 1)
    expect(get).toHaveBeenCalledTimes(1)
    expect(get).toHaveBeenCalledWith("/server/players/search", {
      params: { query: { q: "bio", limit: "20" } },
    })
  })
})

describe("initSearch", () => {
  it("applies the deep link and fetches once", async () => {
    get.mockResolvedValue(firstPage("biome"))
    const ctx = createCtx()

    initSearch(ctx, { q: "bi", group: "moder" })

    await waitForResults(ctx, 1)
    expect(ctx.get(searchQuery)).toBe("bi")
    expect(ctx.get(searchGroup)).toBe("moder")
    expect(get).toHaveBeenCalledTimes(1)
  })

  it("ignores an unknown group", async () => {
    get.mockResolvedValue(firstPage("biome"))
    const ctx = createCtx()

    initSearch(ctx, { q: "bi", group: "unknown" })

    await waitForResults(ctx, 1)
    expect(ctx.get(searchGroup)).toBeNull()
    expect(get).toHaveBeenCalledWith("/server/players/search", {
      params: { query: { q: "bi", limit: "20" } },
    })
  })

  it("does not fetch without a deep link query", () => {
    const ctx = createCtx()

    initSearch(ctx)

    expect(ctx.get(searchQuery)).toBe("")
    expect(get).not.toHaveBeenCalled()
  })
})

describe("applySearchParams", () => {
  it("updates the atoms without requesting anything", () => {
    const ctx = createCtx()

    applySearchParams(ctx, { q: "bi", group: "default" })

    expect(ctx.get(searchQuery)).toBe("bi")
    expect(ctx.get(searchGroup)).toBe("default")
    expect(get).not.toHaveBeenCalled()
  })

  it("does not clear an existing query when the URL has no params", () => {
    const ctx = createCtx()
    searchQuery(ctx, "bi")
    searchGroup(ctx, "moder")

    applySearchParams(ctx)

    expect(ctx.get(searchQuery)).toBe("bi")
    expect(ctx.get(searchGroup)).toBe("moder")
  })
})

describe("searchMore", () => {
  it("appends the next cursor page without duplicates", async () => {
    get.mockResolvedValue(page([hit("biome"), hit("biome2")]))
    const ctx = createCtx()
    searchQuery(ctx, "bi")
    searchResults.dataAtom(ctx, page([hit("biome")], "biome") as never)

    await searchMore(ctx)

    expect(get).toHaveBeenCalledWith("/server/players/search", {
      params: { query: { q: "bi", limit: "20", cursor: "biome" } },
    })
    expect(ctx.get(searchResults.dataAtom)?.data.map((item) => item.nickname))
      .toEqual(["biome", "biome2"])
  })

  it("does nothing without a cursor", async () => {
    const ctx = createCtx()
    searchQuery(ctx, "bi")
    searchResults.dataAtom(ctx, page([hit("biome")]) as never)

    await searchMore(ctx)

    expect(get).not.toHaveBeenCalled()
  })
})
