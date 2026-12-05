import {
  atom, action, reatomAsync, sleep, withAbort, withErrorAtom, withStatusesAtom,
  withDataAtom,
} from "@reatom/framework"
import { client } from "@/shared/lib/client-wrapper"
import { logError } from "@/shared/lib/log"

/**
 * Concept only: not committed, not linked from the navigation. Types are local
 * because the generated OpenAPI schema has not been refreshed yet.
 */
export type SearchGroup = "arkhont" | "authentic" | "loyal" | "default" | "dev" | "helper" | "moder" | "testers"

export const SEARCH_GROUPS: SearchGroup[] = [
  "arkhont", "authentic", "loyal", "helper", "moder", "dev", "testers", "default",
]

/** Donation tiers, staff roles and the base player group, shown separately. */
export const DONATE_GROUPS_FILTER: SearchGroup[] = ["arkhont", "authentic", "loyal"]
export const STAFF_GROUPS_FILTER: SearchGroup[] = ["moder"]
export const PLAYER_GROUPS_FILTER: SearchGroup[] = ["default"]

export const MIN_QUERY = 2

export type PlayerSearchHit = {
  nickname: string
  uuid: string
  group: string
  avatar: string | null
}

export type PlayerSearchMeta = {
  hasNextPage: boolean
  nextCursor: string | null
}

type PlayerSearchPage = {
  data: PlayerSearchHit[]
  meta: PlayerSearchMeta
}

const PAGE_SIZE = 20
const DEBOUNCE_MS = 250

async function request(q: string, group: SearchGroup | null, cursor?: string) {
  return client.raw.get<PlayerSearchPage>("/server/players/search", {
    params: {
      query: {
        q,
        limit: PAGE_SIZE,
        ...(group ? { group } : {}),
        ...(cursor ? { cursor } : {}),
      },
    },
  })
}

export const searchQuery = atom("", "searchConcept.query")
export const searchGroup = atom<SearchGroup | null>(null, "searchConcept.group")

export const resetSearch = action((ctx) => {
  searchResults.dataAtom.reset(ctx)
}, "searchConcept.reset")

/** First page for the current query/group; `withAbort` drops the previous
 * keystroke's request before the debounce elapses. */
export const searchResults = reatomAsync(
  async (ctx, params: { q: string, group: SearchGroup | null }) => {
    await ctx.schedule(() => sleep(DEBOUNCE_MS))

    return await ctx.schedule(() => request(params.q, params.group))
  },
  {
    name: "searchConcept.fetch",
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
  name: "searchConcept.more",
  onFulfill: (ctx, page) => {
    if (!page) return

    const current = ctx.get(searchResults.dataAtom)?.data ?? []
    const seen = new Set(current.map((item) => item.nickname.toLowerCase()))

    searchResults.dataAtom(ctx, (state) => state ? {
      data: [...current, ...page.data.filter((item) => !seen.has(item.nickname.toLowerCase()))],
      meta: page.meta,
    } : { data: page.data, meta: page.meta })
  },
  onReject: (_, error) => logError(error),
}).pipe(
  withAbort(),
  withStatusesAtom(),
  withErrorAtom(),
)
