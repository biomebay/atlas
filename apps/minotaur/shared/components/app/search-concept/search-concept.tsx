import { reatomComponent, useUpdate } from "@reatom/npm-react"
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
import {
  searchQuery, searchGroup, searchResults, searchMore, resetSearch,
  DONATE_GROUPS_FILTER, STAFF_GROUPS_FILTER, PLAYER_GROUPS_FILTER, MIN_QUERY, type SearchGroup,
} from "./search-concept.model"

/**
 * Concept only: hardcoded strings and no navigation entry. The layout is what
 * a real `/search` page would look like: filters on the left, results right.
 */

const groupLabel = (group: string) => {
  const key = `player.groups.${group}` as keyof typeof translate
  const label = translate[key] as unknown

  return typeof label === "function" ? (label as () => string)() : group
}

const EXAMPLES = ["bi", "cherry", "a", "pur"]

const playersLabel = (count: number) => {
  const mod100 = count % 100
  const mod10 = count % 10

  if (mod100 >= 11 && mod100 <= 14) return "игроков"
  if (mod10 === 1) return "игрок"
  if (mod10 >= 2 && mod10 <= 4) return "игрока"

  return "игроков"
}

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

const FilterPanel = reatomComponent<{ showTitle?: boolean }>(({ ctx, showTitle = true }) => {
  const group = ctx.spy(searchGroup)

  const section = (title: string, values: SearchGroup[]) => {
    const selected = values.find((value) => value === group)

    return (
      <details className="group/section">
        <summary className="flex h-9 cursor-pointer list-none items-center justify-between gap-2 rounded-lg
          px-2.5 text-sm text-neutral-400 duration-150 hover:bg-neutral-800/70 hover:text-neutral-100">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate">{title}</span>
            {selected && (
              <span className="truncate rounded bg-green-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-green-300">
                {groupLabel(selected)}
              </span>
            )}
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
  }

  return (
    <div className="flex flex-col gap-3">
      {showTitle && (
        <div className="flex items-center justify-between">
          <Typography className="text-sm font-semibold text-neutral-100">Фильтры</Typography>
          {group && (
            <button
              type="button"
              onClick={() => searchGroup(ctx, null)}
              className="text-xs font-medium text-neutral-500 duration-150 hover:text-neutral-200"
            >
              Сбросить
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col gap-0.5">
        <FilterRow title="Все" active={!group} onClick={() => searchGroup(ctx, null)} />
        {section("Донат", DONATE_GROUPS_FILTER)}
        {section("Служебные", STAFF_GROUPS_FILTER)}
        {section("Игроки", PLAYER_GROUPS_FILTER)}
      </div>
    </div>
  )
}, "SearchFilterPanel")

const GroupBadge = ({ group }: { group: string }) => (
  <span className="rounded-md bg-neutral-800 px-1.5 py-0.5 text-[11px] font-semibold text-neutral-300">
    {groupLabel(group)}
  </span>
)

const PlayerRow = ({ nickname, avatar, group }: {
  nickname: string
  avatar: string | null
  group: string
}) => (
  <Link
    href={createLink("player", nickname)}
    className="group flex items-center gap-3 rounded-xl bg-neutral-900 p-3
      duration-150 hover:bg-neutral-800"
  >
    <Avatar
      nickname={nickname}
      url={avatar && !avatar.includes("fallback/") ? avatar : `https://mc-heads.net/avatar/${nickname}/64`}
      className="size-10 shrink-0 rounded-lg"
    />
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

const SearchInput = reatomComponent(({ ctx }) => {
  const query = ctx.spy(searchQuery)

  return (
    <div className="relative flex w-full items-center">
      <Icon name="sprite:search" className="absolute left-4 z-1 size-4 text-neutral-400" />
      <Input
        value={query}
        onChange={(event) => searchQuery(ctx, event.target.value)}
        type="text"
        inputMode="search"
        autoComplete="off"
        placeholder="Ник игрока"
        aria-label="Поиск игрока"
        className="h-11 pl-11 pr-11"
      />
      {query.length > 0 && (
        <button
          type="button"
          onClick={() => searchQuery(ctx, "")}
          aria-label="Очистить"
          className="absolute right-2 z-1 flex size-7 items-center justify-center rounded-lg
            text-neutral-400 duration-150 hover:bg-neutral-700 hover:text-neutral-100"
        >
          <Icon name="sprite:x" className="size-3.5" />
        </button>
      )}
    </div>
  )
}, "SearchInput")

const MobileFilters = reatomComponent(({ ctx }) => {
  const group = ctx.spy(searchGroup)

  return (
    <details className="group rounded-xl bg-neutral-900 lg:hidden">
      <summary className="flex h-11 cursor-pointer list-none items-center justify-between px-4 text-sm font-semibold text-neutral-200">
        <span className="flex items-center gap-2">
          <Icon name="sprite:filter" className="size-4 text-neutral-400" />
          Фильтры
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

export const SearchConcept = reatomComponent(({ ctx }) => {
  const query = ctx.spy(searchQuery)
  const group = ctx.spy(searchGroup)
  const data = ctx.spy(searchResults.dataAtom)?.data ?? []
  const meta = ctx.spy(searchResults.dataAtom)?.meta ?? null
  const fetching = ctx.spy(searchResults.statusesAtom)
  const loadingMore = ctx.spy(searchMore.statusesAtom).isPending
  const error = ctx.spy(searchResults.errorAtom)

  const term = query.trim()
  const tooShort = term.length > 0 && term.length < MIN_QUERY

  useUpdate((ctx) => {
    if (term.length < MIN_QUERY) {
      resetSearch(ctx)
      return
    }

    searchResults(ctx, { q: term, group })
  }, [term, group])

  const showHint = term.length === 0
  const showEmpty = !showHint && !tooShort && !fetching.isPending && !error && data.length === 0

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 py-6">
      <div className="flex flex-col gap-2">
        <Typography className="text-3xl font-semibold">Поиск игроков</Typography>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        <aside className="hidden lg:sticky lg:top-4 lg:flex lg:max-h-[calc(100dvh-2rem)] lg:shrink-0">
          <div className="w-full rounded-xl bg-neutral-900 p-3">
            <div className={scrollableVariant({ className: "max-h-[calc(100dvh-4rem)] overflow-y-auto pr-1" })}>
              <FilterPanel />
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-3">
          <MobileFilters />
          <SearchInput />

          {showHint && (
            <div className="flex flex-col items-center gap-4 rounded-xl bg-neutral-900 px-6 py-14 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-neutral-800">
                <Icon name="sprite:search" className="size-5 text-neutral-400" />
              </div>
              <div className="flex flex-col gap-1">
                <Typography className="font-semibold">Введите ник</Typography>
                <Typography color="gray" className="text-sm">
                  Минимум {MIN_QUERY} символа, поиск по началу ника.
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
          )}

          {tooShort && (
            <Typography color="gray" className="py-8 text-center text-sm">
              Минимум {MIN_QUERY} символа.
            </Typography>
          )}

          {error && (
            <div className="flex flex-col items-center gap-3 rounded-xl bg-red-500/10 px-6 py-8 text-center">
              <Typography className="text-sm text-red-200">
                Не удалось загрузить результаты
              </Typography>
              <Button
                background="default"
                onClick={() => searchResults(ctx, { q: term, group })}
                className="h-9 px-4 text-sm font-semibold"
              >
                Повторить
              </Button>
            </div>
          )}

          {!showHint && !tooShort && !error && (
            <div className="flex flex-col gap-3">
              {fetching.isPending && data.length === 0 && (
                <div className="flex flex-col gap-2">
                  {Array.from({ length: 5 }).map((_, index) => <ResultSkeleton key={index} />)}
                </div>
              )}

              {data.length > 0 && (
                <>
                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span>
                      {data.length}{meta?.hasNextPage ? "+" : ""} {playersLabel(data.length)}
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
                  <div className="flex flex-col gap-2">
                    {data.map((player) => (
                      <PlayerRow
                        key={player.uuid}
                        nickname={player.nickname}
                        avatar={player.avatar}
                        group={player.group}
                      />
                    ))}
                  </div>
                  {meta?.hasNextPage && (
                    <Button
                      background="default"
                      disabled={loadingMore}
                      withSpinner={true}
                      isLoading={loadingMore}
                      onClick={() => searchMore(ctx)}
                      className="mx-auto mt-1 h-10 px-5 text-sm font-semibold"
                    >
                      Показать ещё
                    </Button>
                  )}
                </>
              )}

              {showEmpty && (
                <div className="flex flex-col items-center gap-2 rounded-xl bg-neutral-900 px-6 py-10 text-center">
                  <Typography className="font-semibold">Ничего не найдено</Typography>
                  <Typography color="gray" className="text-sm">
                    Проверьте ник или снимите фильтр по группе.
                  </Typography>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}, "SearchConcept")
