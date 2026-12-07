import { reatomComponent } from "@reatom/npm-react"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/input"
import { Icon } from "@/shared/ui/icon"
import { Toolbar, ToolbarActions, ToolbarSelect } from "@/shared/ui/toolbar"
import { translate } from "@/shared/locales/helpers"
import { news, newsState } from "../models/news-list.model"

const NewsFilterSearch = reatomComponent(({ ctx }) => {
  const query = ctx.spy(newsState.filters.searchQuery)

  return (
    <div className="relative flex h-11 w-full items-center sm:max-w-md">
      <Icon name="sprite:search" className="absolute left-4 z-1 size-4 text-neutral-400" />
      <Input
        className="h-11 pl-11 pr-11"
        type="text"
        inputMode="search"
        autoComplete="off"
        placeholder={translate["news.search.placeholder"]()}
        aria-label={translate["news.search.placeholder"]()}
        onChange={(event) => newsState.filters.searchQuery.onChangeEvent(ctx, event)}
        value={query}
        maxLength={1024}
      />
      {query.length > 0 && (
        <Button
          type="button"
          size="headless"
          onClick={() => {
            newsState.filters.searchQuery(ctx, "")
            news.applyFilters(ctx)
          }}
          aria-label={translate["news.search.clear"]()}
          className="absolute right-2 z-1 flex size-7 items-center justify-center rounded-lg
            text-neutral-400 duration-150 hover:bg-neutral-700 hover:text-neutral-100"
        >
          <Icon name="sprite:x" className="size-3.5" />
        </Button>
      )}
    </div>
  )
}, "NewsFilterSearch")

const NewsFilterSort = reatomComponent(({ ctx }) => {
  const asc = ctx.spy(newsState.filters.asc)

  const items = [
    { value: "new", label: translate["news.sort.new"]() },
    { value: "old", label: translate["news.sort.old"]() },
  ]

  return (
    <ToolbarSelect
      label={translate["news.sort.label"]()}
      items={items}
      value={[asc ? "old" : "new"]}
      onValueChange={(value) => newsState.filters.asc(ctx, value === "old")}
    />
  )
}, "NewsFilterSort")

export const NewsFilters = () => {
  return (
    <Toolbar>
      <NewsFilterSearch />
      <ToolbarActions>
        <NewsFilterSort />
      </ToolbarActions>
    </Toolbar>
  )
}
