import { reatomComponent } from "@reatom/npm-react"
import { Icon } from "@/shared/ui/icon"
import { Typography } from "@/shared/ui/typography"
import { Avatar } from "@/shared/ui/avatar"
import { Skeleton } from "@/shared/ui/skeleton"
import { Input } from "@/shared/ui/input"
import { Button } from "@/shared/ui/button"
import { Link } from "@/shared/components/config/link/link"
import { createLink } from "@/shared/components/config/link/link.model"
import { scrollableVariant } from "@/shared/consts/style-variants"
import { translate } from "@/shared/locales/helpers"
import { pageState } from "@/shared/models/page-context.model"
import {
  searchQuery, searchGroup, searchResults, searchMore,
  DONATE_GROUPS_FILTER, STAFF_GROUPS_FILTER, PLAYER_GROUPS_FILTER, MIN_QUERY,
  recentSearchTargets, selectRecentTargets, rememberSearchTarget, clearRecentSearchTargets,
  type SearchGroup, type PlayerSearchHit,
} from "./search.model"

const groupLabel = (group: string) =>
  (translate[`player.groups.${group}` as keyof typeof translate] as unknown as () => string)()

const EXAMPLES = ["bi", "cherry", "a", "pur"]

const FilterRow = ({ active, title, onClick }: {
  active: boolean
  title: string
  onClick: () => void
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`flex h-9 w-full items-center justify-between rounded-lg px-2.5 text-left text-sm duration-150
      ${active
        ? "bg-neutral-800 font-semibold text-neutral-50"
        : "text-neutral-400 hover:bg-neutral-800/70 hover:text-neutral-100"
      }`}
  >
    <span className="truncate">{title}</span>
    {active && <Icon name="sprite:check" className="size-3.5 shrink-0 text-green-400" />}
  </button>
)

const FilterSection = reatomComponent<{
  title: string
  values: SearchGroup[]
  group: SearchGroup | null
}>(({ ctx, title, values, group }) => {
  const selected = values.find((value) => value === group)

  return (
    <details className="group/section">
      <summary className="flex h-9 cursor-pointer list-none items-center justify-between gap-2 rounded-lg
        px-2.5 text-sm text-neutral-400 duration-150 hover:bg-neutral-800/70 hover:text-neutral-100">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate">{title}</span>
          {selected ? (
            <span className="truncate rounded bg-green-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-green-300">
              {groupLabel(selected)}
            </span>
          ) : null}
        </span>
        <Icon
          name="sprite:chevron-down"
          className="size-3.5 shrink-0 text-neutral-500 duration-150 group-open/section:rotate-180"
        />
      </summary>
      <div className="flex flex-col gap-0.5 py-0.5">
        {values.map((value) => (
          <FilterRow
            key={value}
            title={groupLabel(value)}
            active={group === value}
            onClick={() => searchGroup(ctx, value)}
          />
        ))}
      </div>
    </details>
  )
}, "SearchFilterSection")

const FilterPanel = reatomComponent<{ showTitle?: boolean }>(({ ctx, showTitle = true }) => {
  const group = ctx.spy(searchGroup)

  return (
    <div className="flex flex-col gap-3">
      {showTitle && (
        <div className="flex items-center justify-between">
          <Typography className="text-sm font-semibold text-neutral-100">
            {translate["search.filters"]()}
          </Typography>
          {group && (
            <button
              type="button"
              onClick={() => searchGroup(ctx, null)}
              className="text-xs font-medium text-neutral-500 duration-150 hover:text-neutral-200"
            >
              {translate["search.reset"]()}
            </button>
          )}
        </div>
      )}
      <div className="flex flex-col gap-0.5">
        <FilterRow
          title={translate["search.all"]()}
          active={!group}
          onClick={() => searchGroup(ctx, null)}
        />
        <FilterSection title={translate["search.sections.donate"]()} values={DONATE_GROUPS_FILTER} group={group} />
        <FilterSection title={translate["search.sections.staff"]()} values={STAFF_GROUPS_FILTER} group={group} />
        <FilterSection title={translate["search.sections.players"]()} values={PLAYER_GROUPS_FILTER} group={group} />
      </div>
    </div>
  )
}, "SearchFilterPanel")

const SearchAside = () => (
  <aside className="hidden lg:sticky lg:top-4 lg:flex lg:max-h-[calc(100dvh-2rem)] lg:shrink-0">
    <div className="w-full rounded-xl bg-neutral-900 p-3">
      <div className={scrollableVariant({ className: "max-h-[calc(100dvh-4rem)] overflow-y-auto pr-1" })}>
        <FilterPanel />
      </div>
    </div>
  </aside>
)

const GroupBadge = ({ group }: { group: string }) => (
  <span className="rounded-md bg-neutral-800 px-1.5 py-0.5 text-[11px] font-semibold text-neutral-300">
    {groupLabel(group)}
  </span>
)

const PlayerRow = ({ nickname, avatar, group, onOpen }: {
  nickname: string
  avatar: string | null
  group: string
  onOpen?: () => void
}) => (
  <Link
    href={createLink("player", nickname)}
    onClick={onOpen}
    className="group flex items-center gap-3 rounded-xl bg-neutral-900 p-3
      duration-150 hover:bg-neutral-800"
  >
    <Avatar nickname={nickname} url={avatar ?? ""} className="size-10 shrink-0 rounded-lg" />
    <div className="flex min-w-0 flex-col gap-0.5">
      <Typography className="truncate text-sm font-semibold text-neutral-100">{nickname}</Typography>
      <GroupBadge group={group} />
    </div>
    <Icon name="sprite:chevron-right" className="ml-auto size-4 shrink-0 text-neutral-600 duration-150 group-hover:text-neutral-300" />
  </Link>
)

const ResultSkeleton = () => (
  <div className="flex items-center gap-3 rounded-xl bg-neutral-900 p-3">
    <Skeleton className="size-10 rounded-lg" />
    <div className="flex flex-col gap-1">
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-3 w-16" />
    </div>
  </div>
)

const ResultsSkeleton = () => (
  <div className="flex flex-col gap-2">
    {Array.from({ length: 5 }).map((_, index) => <ResultSkeleton key={index} />)}
  </div>
)

const ResultsEmpty = () => (
  <div className="flex flex-col items-center gap-2 rounded-xl bg-neutral-900 px-6 py-10 text-center">
    <Typography className="font-semibold">{translate["search.empty"]()}</Typography>
    <Typography color="gray" className="text-sm">
      {translate["search.empty-hint"]()}
    </Typography>
  </div>
)

const ResultsHeader = reatomComponent<{ count: number, hasNextPage: boolean }>(({ ctx, count, hasNextPage }) => {
  const group = ctx.spy(searchGroup)

  return (
    <div className="flex items-center justify-between text-xs text-neutral-500">
      <span>
        {translate["search.found"]({ count: `${count}${hasNextPage ? "+" : ""}` })}
      </span>
      {group && (
        <button
          type="button"
          onClick={() => searchGroup(ctx, null)}
          className="flex items-center gap-1 rounded-md bg-neutral-900 px-2 py-1 text-neutral-400
            duration-150 hover:text-neutral-100"
        >
          {groupLabel(group)}
          <Icon name="sprite:x" className="size-3" />
        </button>
      )}
    </div>
  )
}, "SearchResultsHeader")

const ResultsList = reatomComponent<{ data: PlayerSearchHit[] }>(({ ctx, data }) => (
  <div className="flex flex-col gap-2">
    {data.map((player) => (
      <PlayerRow
        key={player.uuid}
        nickname={player.nickname}
        avatar={player.avatar}
        group={player.group}
        onOpen={() => rememberSearchTarget(ctx, player)}
      />
    ))}
  </div>
), "SearchResultsList")

const ResultsMore = reatomComponent(({ ctx }) => {
  const loading = ctx.spy(searchMore.statusesAtom).isPending

  return (
    <Button
      background="default"
      disabled={loading}
      withSpinner={true}
      isLoading={loading}
      onClick={() => searchMore(ctx)}
      className="mx-auto mt-1 h-10 px-5 text-sm font-semibold"
    >
      {translate["search.more"]()}
    </Button>
  )
}, "SearchResultsMore")

const SearchResults = reatomComponent(({ ctx }) => {
  const pending = ctx.spy(searchResults.statusesAtom).isPending
  const data = ctx.spy(searchResults.dataAtom)?.data ?? []

  if (pending && data.length === 0) return <ResultsSkeleton />
  if (data.length === 0) return <ResultsEmpty />

  const hasNextPage = ctx.spy(searchResults.dataAtom)?.meta?.hasNextPage ?? false

  return (
    <div className="flex flex-col gap-3">
      <ResultsHeader count={data.length} hasNextPage={hasNextPage} />
      <ResultsList data={data} />
      {hasNextPage && <ResultsMore />}
    </div>
  )
}, "SearchResults")

const SearchInput = reatomComponent(({ ctx }) => {
  const query = ctx.spy(searchQuery)

  return (
    <div className="relative flex w-full items-center">
      <Icon name="sprite:search" className="absolute left-4 z-1 size-4 text-neutral-400" />
      <Input
        value={query}
        onChange={(e) => searchQuery(ctx, e.target.value)}
        type="text"
        inputMode="search"
        autoComplete="off"
        maxLength={32}
        placeholder={translate["search.placeholder"]()}
        aria-label={translate["search.title"]()}
        className="h-11 pl-11 pr-11"
      />
      {query.length > 0 && (
        <button
          type="button"
          onClick={() => searchQuery(ctx, "")}
          aria-label={translate["search.clear"]()}
          className="absolute right-2 z-1 flex size-7 items-center justify-center rounded-lg
            text-neutral-400 duration-150 hover:bg-neutral-700 hover:text-neutral-100"
        >
          <Icon name="sprite:x" className="size-3.5" />
        </button>
      )}
    </div>
  )
}, "SearchInput")

const RecentTargets = reatomComponent(({ ctx }) => {
  const targets = selectRecentTargets(ctx.spy(recentSearchTargets))

  if (!ctx.spy(pageState.isClientside) || targets.length === 0) return null

  return (
    <section className="flex flex-col gap-3 rounded-xl bg-neutral-900 p-4">
      <div className="flex items-center justify-between gap-3">
        <Typography className="text-sm font-semibold text-neutral-100">
          {translate["search.recent-title"]()}
        </Typography>
        <button
          type="button"
          onClick={() => clearRecentSearchTargets(ctx)}
          className="text-xs font-medium text-neutral-500 duration-150 hover:text-neutral-200"
        >
          {translate["search.clear"]()}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {targets.map((target) => (
          <Link
            key={target.uuid}
            href={createLink("player", target.nickname)}
            onClick={() => rememberSearchTarget(ctx, target)}
            className="flex h-9 max-w-52 items-center gap-2 rounded-lg bg-neutral-800 py-1 pl-1 pr-3
              text-sm text-neutral-200 duration-150 hover:bg-neutral-700 hover:text-neutral-50"
          >
            <Avatar nickname={target.nickname} url={target.avatar ?? ""} className="size-7 shrink-0 rounded-md" />
            <span className="truncate">{target.nickname}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}, "SearchRecentTargets")

const SearchHint = reatomComponent(({ ctx }) => (
  <div className="flex flex-col gap-3">
    <RecentTargets />
    <div className="flex flex-col items-center gap-4 rounded-xl bg-neutral-900 px-6 py-14 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-neutral-800">
        <Icon name="sprite:search" className="size-5 text-neutral-400" />
      </div>
      <div className="flex flex-col gap-1">
        <Typography className="font-semibold">{translate["search.hint-title"]()}</Typography>
        <Typography color="gray" className="text-sm">
          {translate["search.hint-text"]({ count: MIN_QUERY })}
        </Typography>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {EXAMPLES.map((example) => (
          <Button
            key={example}
            background="default"
            onClick={() => searchQuery(ctx, example)}
            className="h-8 rounded-lg px-3 text-xs font-semibold text-neutral-300"
          >
            {example}
          </Button>
        ))}
      </div>
    </div>
  </div>
), "SearchHint")

const SearchTooShort = () => (
  <Typography color="gray" className="py-8 text-center text-sm">
    {translate["search.too-short"]({ count: MIN_QUERY })}
  </Typography>
)

const SearchError = reatomComponent(({ ctx }) => (
  <div className="flex flex-col items-center gap-3 rounded-xl bg-red-500/10 px-6 py-8 text-center">
    <Typography className="text-sm text-red-200">{translate["search.error"]()}</Typography>
    <Button
      background="default"
      onClick={() => {
        const term = ctx.get(searchQuery).trim()
        if (term.length >= MIN_QUERY) {
          searchResults(ctx, { q: term, group: ctx.get(searchGroup) })
        }
      }}
      className="h-9 px-4 text-sm font-semibold"
    >
      {translate["search.retry"]()}
    </Button>
  </div>
), "SearchError")

const SearchBody = reatomComponent(({ ctx }) => {
  const term = ctx.spy(searchQuery).trim()

  if (term.length === 0) return <SearchHint />
  if (term.length < MIN_QUERY) return <SearchTooShort />
  if (ctx.spy(searchResults.errorAtom)) return <SearchError />
  return <SearchResults />
}, "SearchBody")

const MobileFilters = reatomComponent(({ ctx }) => {
  const group = ctx.spy(searchGroup)

  return (
    <details className="group rounded-xl bg-neutral-900 lg:hidden">
      <summary className="flex h-11 cursor-pointer list-none items-center justify-between px-4 text-sm font-semibold text-neutral-200">
        <span className="flex items-center gap-2">
          <Icon name="sprite:filter" className="size-4 text-neutral-400" />
          {translate["search.filters"]()}
          {group && (
            <span className="rounded-md bg-green-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-green-300">
              {groupLabel(group)}
            </span>
          )}
        </span>
        <Icon name="sprite:chevron-down" className="size-4 text-neutral-400 duration-150 group-open:rotate-180" />
      </summary>
      <div className="border-t border-neutral-800 p-3">
        <div className={scrollableVariant({ className: "max-h-[50dvh] overflow-y-auto pr-1" })}>
          <FilterPanel showTitle={false} />
        </div>
      </div>
    </details>
  )
}, "SearchMobileFilters")

export const Search = () => (
  <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 py-6">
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
