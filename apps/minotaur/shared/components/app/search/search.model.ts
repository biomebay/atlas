import {
  atom, action, reatomAsync, sleep, withAbort, withDataAtom,
  withErrorAtom, withStatusesAtom,
} from "@reatom/framework"
import { withLocalStorage } from "@reatom/persist-web-storage"
import { client } from "@/shared/lib/client-wrapper"
import { logError } from "@/shared/lib/log"
import { pageState } from "@/shared/models/page-context.model"

export type SearchHits = ExtractApiData<"getServerPlayersSearch">["data"]
export type PlayerSearchHit = SearchHits["data"][number]
export type PlayerSearchMeta = SearchHits["meta"]

/** Donate/staff/player groups allowed by the API query. */
export type SearchGroup = NonNullable<ExtractApiParams<"getServerPlayersSearch">["query"]["group"]>

export const SEARCH_GROUPS: SearchGroup[] = [
  "arkhont", "authentic", "loyal", "helper", "moder", "dev", "testers", "default",
]

/** Donation tiers, staff roles and the base player group, shown separately. */
export const DONATE_GROUPS_FILTER: SearchGroup[] = ["arkhont", "authentic", "loyal"]
export const STAFF_GROUPS_FILTER: SearchGroup[] = ["moder"]
export const PLAYER_GROUPS_FILTER: SearchGroup[] = ["default"]

export const MIN_QUERY = 2

const PAGE_SIZE = 20
const DEBOUNCE_MS = 250

/** Clicks remembered for the empty state. */
export const RECENT_TARGETS_LIMIT = 12

export type RecentSearchTarget = Pick<PlayerSearchHit, "uuid" | "nickname" | "avatar">

export const isRecentSearchTarget = (value: unknown): value is RecentSearchTarget => {
  if (typeof value !== "object" || value === null) return false

  const target = value as Partial<RecentSearchTarget>

  return typeof target.uuid === "string"
    && typeof target.nickname === "string"
    && (target.avatar === null || typeof target.avatar === "string")
}

/** Newest first, one entry per uuid; keeps storage from growing past the limit. */
export const pushRecentTarget = (
  state: RecentSearchTarget[],
  target: RecentSearchTarget,
  limit = RECENT_TARGETS_LIMIT,
) => [target, ...state.filter((item) => item.uuid !== target.uuid)].slice(0, limit)

export const isSearchGroup = (value: string): value is SearchGroup =>
  (SEARCH_GROUPS as string[]).includes(value)

async function request(q: string, group: SearchGroup | null, cursor?: string) {
  return client.get("/server/players/search", {
    params: {
      query: {
        q,
        limit: String(PAGE_SIZE),
        ...(group ? { group } : {}),
        ...(cursor ? { cursor } : {}),
      },
    },
  })
}

export const searchQuery = atom("", "search.query")
export const searchGroup = atom<SearchGroup | null>(null, "search.group")

/** Local-only click history; avatars are a snapshot, the nickname is the truth. */
export const recentSearchTargets = atom<RecentSearchTarget[]>([], "search.recentTargets").pipe(
  withLocalStorage({ key: "search-recent-targets" })
)

export const selectRecentTargets = (state: RecentSearchTarget[]) =>
  state.filter(isRecentSearchTarget).slice(0, RECENT_TARGETS_LIMIT)

export const rememberSearchTarget = action((ctx, target: RecentSearchTarget) => {
  recentSearchTargets(ctx, (state) => pushRecentTarget(
    state.filter(isRecentSearchTarget),
    { uuid: target.uuid, nickname: target.nickname, avatar: target.avatar },
  ))
}, "search.rememberTarget")

export const clearRecentSearchTargets = action((ctx) => {
  recentSearchTargets(ctx, [])
}, "search.clearRecentTargets")

export const resetSearch = action((ctx) => {
  searchResults.dataAtom.reset(ctx)
}, "search.reset")

/** First page for the current query/group; `withAbort` drops the previous
 * keystroke's request before the debounce elapses. */
export const searchResults = reatomAsync(
  async (ctx, params: { q: string, group: SearchGroup | null }) => {
    await ctx.schedule(() => sleep(DEBOUNCE_MS))

    return await ctx.schedule(() => request(params.q, params.group))
  },
  {
    name: "search.fetch",
    onReject: (_, error) => logError(error),
  },
).pipe(
  withAbort(),
  withDataAtom(null),
  withStatusesAtom(),
  withErrorAtom(),
)

/** Next cursor page, appended to the current list without duplicates. */
export const searchMore = reatomAsync(async (ctx) => {
  const q = ctx.get(searchQuery).trim()
  const cursor = ctx.get(searchResults.dataAtom)?.meta.nextCursor
  if (!q || !cursor) return null

  return await ctx.schedule(() => request(q, ctx.get(searchGroup), cursor))
}, {
  name: "search.more",
  onFulfill: (ctx, page) => {
    if (!page) return

    const current = ctx.get(searchResults.dataAtom)?.data ?? []
    const seen = new Set(current.map((item) => item.nickname.toLowerCase()))

    searchResults.dataAtom(ctx, (state) => state ? {
      data: [...current, ...page.data.filter((item) => !seen.has(item.nickname.toLowerCase()))],
      meta: page.meta,
    } : page)
  },
  onReject: (_, error) => logError(error),
}).pipe(
  withAbort(),
  withStatusesAtom(),
  withErrorAtom(),
)

/** Runs the current query/group through the fetch action. */
export const syncSearch = action((ctx) => {
  const term = ctx.get(searchQuery).trim()
  if (term.length < MIN_QUERY) {
    resetSearch(ctx)
    return
  }

  searchResults(ctx, { q: term, group: ctx.get(searchGroup) })
}, "search.sync")

/** Applies `?q` and `?group`; the atom subscriptions start the fetch. */
export const applySearchParams = action((ctx, params?: Record<string, string>) => {
  const initialQuery = params?.q ?? ""
  const initialGroup = params?.group ?? ""

  if (initialQuery) searchQuery(ctx, initialQuery.slice(0, 32))
  if (isSearchGroup(initialGroup)) searchGroup(ctx, initialGroup)
}, "search.applyParams")

/** Reads the URL of the current page (or the passed params) and starts the first fetch. */
export const initSearch = action((ctx, params?: Record<string, string>) => {
  applySearchParams(ctx, params ?? ctx.get(pageState.urlParsed)?.search)
  syncSearch(ctx)
}, "search.init")
