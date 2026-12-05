import { reatomComponent } from "@reatom/npm-react"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/input"
import { Icon } from "@/shared/ui/icon"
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
        <button
          type="button"
          onClick={() => {
            newsState.filters.searchQuery(ctx, "")
            news.reset(ctx)
            news.refetchAll(ctx)
          }}
          aria-label={translate["news.search.clear"]()}
          className="absolute right-2 z-1 flex size-7 items-center justify-center rounded-lg
            text-neutral-400 duration-150 hover:bg-neutral-700 hover:text-neutral-100"
        >
          <Icon name="sprite:x" className="size-3.5" />
        </button>
      )}
    </div>
  )
}, "NewsFilterSearch")

const SortChip = ({ active, children, onClick, disabled }: {
  active: boolean
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
}) => (
  <Button
    background={active ? "default" : "compound"}
    aria-pressed={active}
    disabled={disabled}
    onClick={onClick}
    className={`h-10 rounded-xl px-3 text-sm font-semibold duration-150
      ${active ? "bg-neutral-800 text-neutral-50" : "text-neutral-400 hover:text-neutral-100"}`}
  >
    {children}
  </Button>
)

const NewsFilterSort = reatomComponent(({ ctx }) => {
  const asc = ctx.spy(newsState.filters.asc)
  const pending = ctx.spy(news.fetch.statusesAtom).isPending

  return (
    <div className="flex items-center gap-1">
      <SortChip active={!asc} disabled={pending} onClick={() => newsState.filters.asc(ctx, false)}>
        {translate["news.sort.new"]()}
      </SortChip>
      <SortChip active={asc} disabled={pending} onClick={() => newsState.filters.asc(ctx, true)}>
        {translate["news.sort.old"]()}
      </SortChip>
    </div>
  )
}, "NewsFilterSort")

export const NewsFilters = () => {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <NewsFilterSearch />
      <NewsFilterSort />
    </div>
  )
}
