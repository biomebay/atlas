import {
  atom, action, reatomAsync, sleep, withAbort, withDataAtom,
  withErrorAtom, withStatusesAtom,
} from "@reatom/framework"
import { client } from "@/shared/lib/client-wrapper"
import { logError } from "@/shared/lib/log"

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
