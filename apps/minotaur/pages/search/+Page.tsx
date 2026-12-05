import { useAtom } from "@reatom/npm-react"
import { createPageModel } from "@/shared/lib/events"
import { pageState } from "@/shared/models/page-context.model"
import { Search } from "@/shared/components/app/search/search"
import {
  applySearchParams, initSearch, searchGroup, searchMore, searchQuery, searchResults, syncSearch,
} from "@/shared/components/app/search/search.model"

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
    <div className="w-full px-4">
      <Search />
    </div>
  )
}
