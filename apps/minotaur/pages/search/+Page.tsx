import { useAtom } from "@reatom/npm-react"
import { createPageModel } from "@/shared/lib/events"
import { pageState } from "@/shared/models/page-context.model"
import {
  MobileFilters, SearchAside, SearchBody, SearchInput
} from "@/shared/components/app/search/search"
import {
  applySearchParams, initSearch, searchGroup, searchMore, searchQuery, searchResults, syncSearch,
} from "@/shared/components/app/search/search.model"
import { Typography } from "@/shared/ui/typography"
import { translate } from "@/shared/locales/helpers"

const page = createPageModel({
  name: "search",
  hooks: {
    onConnect: (ctx, dataAtom) => {
      initSearch(ctx)
      const unsubscribeQuery = searchQuery.onChange((ctx) => syncSearch(ctx))
      const unsubscribeGroup = searchGroup.onChange((ctx) => syncSearch(ctx))

      dataAtom(ctx, {
        unsubscribe: () => {
          unsubscribeQuery()
          unsubscribeGroup()
        },
      })
    },
    onSpy: (ctx, dataAtom, urlParsed) => {
      if (!ctx.get(dataAtom)) return

      applySearchParams(ctx, urlParsed?.search)
    },
    onDisconnect: (ctx) => {
      searchResults.abort(ctx)
      searchMore.abort(ctx)
    },
  },
  spyedAtom: pageState.urlParsed,
})

export default function Page() {
  useAtom(page.dataAtom)

  return (
    <div className="flex w-full flex-col gap-6">
      <Typography className="text-3xl font-semibold">{translate["search.title"]()}</Typography>
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        <SearchAside />
        <div className="flex min-w-0 flex-col gap-3">
          <MobileFilters />
          <SearchInput />
          <SearchBody />
        </div>
      </div>
    </div>
  )
}
