import { reatomComponent, useUpdate } from "@reatom/npm-react"
import { Icon } from "@/shared/ui/icon"
import { Input } from "@/shared/ui/input"
import { Button } from "@/shared/ui/button"
import { Typography } from "@/shared/ui/typography"
import { Skeleton } from "@/shared/ui/skeleton"
import { ErrorBlock } from "@/shared/ui/error-block"
import { belkoinImage, charismImage } from "@/shared/consts/images"
import { dayjs } from "@/shared/lib/dayjs"
import { track } from "@/shared/lib/umami"
import { translate } from "@/shared/locales/helpers"
import {
  tasksFetch, tasksMore, taskSearch, taskCurrency, taskSort,
  type TaskCurrency, type TaskItem, type TaskSort,
} from "../models/tasks.model"

const currencyIcon: Record<string, string> = {
  BELKOIN: belkoinImage,
  CHARISM: charismImage,
}

const currencyLabel = (currency: string) =>
  currency === "CHARISM" ? translate["tasks.currency.charism"]() : translate["tasks.currency.belkoin"]()

const formatReward = (value: number) => new Intl.NumberFormat("ru-RU").format(value)

const expiresLabel = (expires: TaskItem["expires"]) => {
  if (!expires) return null
  const date = dayjs(expires as string | Date)
  if (!date.isValid()) return null

  return translate["tasks.expires"]({ date: date.format("D MMM") })
}

const countLabel = (count: number) => {
  const form = new Intl.PluralRules("ru").select(count) as "one" | "few" | "many"
  const key = `tasks.count.${form}` as keyof typeof translate

  return (translate[key] as unknown as (params: { count: number }) => string)({ count })
}

const Chip = ({ active, children, onClick }: {
  active: boolean
  children: React.ReactNode
  onClick: () => void
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`flex h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-semibold duration-150
      ${active
        ? "bg-neutral-800 text-neutral-50"
        : "bg-neutral-900 text-neutral-400 hover:bg-neutral-800/70 hover:text-neutral-100"
      }`}
  >
    {children}
  </button>
)

const TaskTile = ({ task }: { task: TaskItem }) => {
  const expiry = expiresLabel(task.expires)
  const canComplete = task.action_type === "link" && task.action_value

  return (
    <article className="group flex flex-col gap-3 rounded-xl bg-neutral-900 p-4 duration-150 hover:bg-neutral-800/80">
      <div className="flex items-start justify-between gap-2">
        <span className="flex items-center gap-1.5 rounded-md bg-neutral-800/80 px-2 py-0.5 text-[11px] font-semibold text-neutral-400">
          <Icon name="sprite:trophy" className="size-3" />
          {translate["tasks.number"]({ id: task.id })}
        </span>
        {expiry && <span className="text-[11px] text-neutral-500">{expiry}</span>}
      </div>

      <div className="flex flex-1 flex-col gap-1.5">
        <Typography className="text-base font-semibold leading-snug text-neutral-50">
          {task.title}
        </Typography>
        <Typography className="line-clamp-2 text-sm leading-relaxed text-neutral-400">
          {task.description}
        </Typography>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <span className="flex items-center gap-2 rounded-lg bg-neutral-800/70 px-2.5 py-1.5">
          <img src={currencyIcon[task.reward_currency] ?? belkoinImage} alt="" width={20} height={20} />
          <span className="text-sm font-semibold text-neutral-100">{formatReward(task.reward_value)}</span>
          <span className="sr-only">{currencyLabel(task.reward_currency)}</span>
        </span>

        {canComplete && (
          <a
            href={task.action_value ?? "#"}
            target="_blank"
            rel="noreferrer"
            onClick={() => track("task:complete", { task: task.id })}
          >
            <Button background="white" className="h-9 gap-1.5 px-3 text-sm font-semibold">
              {translate["tasks.action.complete"]()}
              <Icon name="sprite:external-link" className="size-3.5" />
            </Button>
          </a>
        )}
      </div>
    </article>
  )
}

const TaskTileSkeleton = () => (
  <div className="flex flex-col gap-3 rounded-xl bg-neutral-900 p-4">
    <div className="flex items-center justify-between">
      <Skeleton className="h-5 w-28" />
      <Skeleton className="h-4 w-16" />
    </div>
    <Skeleton className="h-5 w-3/4" />
    <Skeleton className="h-4 w-full" />
    <div className="flex items-center justify-between pt-1">
      <Skeleton className="h-8 w-24" />
      <Skeleton className="h-9 w-28" />
    </div>
  </div>
)

const TasksEmpty = () => (
  <div className="flex flex-col items-center gap-3 rounded-xl bg-neutral-900 px-6 py-14 text-center">
    <div className="flex size-12 items-center justify-center rounded-full bg-neutral-800">
      <Icon name="sprite:trophy" className="size-5 text-neutral-400" />
    </div>
    <div className="flex flex-col gap-1">
      <Typography className="font-semibold">{translate["tasks.empty"]()}</Typography>
      <Typography color="gray" className="text-sm">{translate["tasks.empty-hint"]()}</Typography>
    </div>
  </div>
)

const TasksFilteredEmpty = reatomComponent(({ ctx }) => (
  <div className="flex flex-col items-center gap-3 rounded-xl bg-neutral-900 px-6 py-14 text-center">
    <div className="flex size-12 items-center justify-center rounded-full bg-neutral-800">
      <Icon name="sprite:search" className="size-5 text-neutral-400" />
    </div>
    <div className="flex flex-col gap-1">
      <Typography className="font-semibold">{translate["tasks.filtered-empty"]()}</Typography>
      <Typography color="gray" className="text-sm">{translate["tasks.filtered-empty-hint"]()}</Typography>
    </div>
    <Button
      background="default"
      className="h-9 px-4 text-sm font-semibold"
      onClick={() => {
        taskSearch(ctx, "")
        taskCurrency(ctx, "ALL")
      }}
    >
      {translate["tasks.reset"]()}
    </Button>
  </div>
), "TasksFilteredEmpty")

export const Tasks = reatomComponent(({ ctx }) => {
  useUpdate(tasksFetch, [])

  const payload = ctx.spy(tasksFetch.dataAtom)
  const fetching = ctx.spy(tasksFetch.statusesAtom)
  const loadingMore = ctx.spy(tasksMore.statusesAtom).isPending
  const error = ctx.spy(tasksFetch.errorAtom)

  const query = ctx.spy(taskSearch)
  const currency = ctx.spy(taskCurrency)
  const sort = ctx.spy(taskSort)

  const term = query.trim().toLowerCase()

  const data = (payload?.data ?? [])
    .filter((task) => currency === "ALL" || task.reward_currency === currency)
    .filter((task) => !term
      || task.title.toLowerCase().includes(term)
      || task.description.toLowerCase().includes(term))
    .sort((left, right) => sort === "reward"
      ? right.reward_value - left.reward_value
      : dayjs(right.created_at).valueOf() - dayjs(left.created_at).valueOf())

  const currencies: TaskCurrency[] = ["ALL", "BELKOIN", "CHARISM"]
  const sorts: { value: TaskSort, label: string }[] = [
    { value: "reward", label: translate["tasks.sort.reward"]() },
    { value: "new", label: translate["tasks.sort.new"]() },
  ]

  if (error) return <ErrorBlock title={error.message} />

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <Typography className="text-3xl font-semibold">{translate["tasks.heading"]()}</Typography>
          <Typography color="gray" className="text-sm">{translate["tasks.subtitle"]()}</Typography>
        </div>
        {!fetching.isPending && (
          <span className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-semibold text-neutral-400">
            {countLabel(data.length)}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="relative flex h-11 w-full items-center xl:max-w-md">
          <Icon name="sprite:search" className="absolute left-4 z-1 size-4 text-neutral-400" />
          <Input
            value={query}
            onChange={(event) => taskSearch(ctx, event.target.value)}
            type="text"
            inputMode="search"
            autoComplete="off"
            maxLength={64}
            placeholder={translate["tasks.search.placeholder"]()}
            aria-label={translate["tasks.search.placeholder"]()}
            className="h-11 pl-11 pr-11"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => taskSearch(ctx, "")}
              aria-label={translate["tasks.search.clear"]()}
              className="absolute right-2 z-1 flex size-7 items-center justify-center rounded-lg
                text-neutral-400 duration-150 hover:bg-neutral-700 hover:text-neutral-100"
            >
              <Icon name="sprite:x" className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            {currencies.map((value) => (
              <Chip key={value} active={currency === value} onClick={() => taskCurrency(ctx, value)}>
                {value === "ALL"
                  ? translate["tasks.currency.all"]()
                  : (
                    <>
                      <img src={currencyIcon[value]} alt="" width={18} height={18} />
                      {currencyLabel(value)}
                    </>
                  )}
              </Chip>
            ))}
          </div>

          <div className="flex items-center gap-1">
            {sorts.map((item) => (
              <Chip key={item.value} active={sort === item.value} onClick={() => taskSort(ctx, item.value)}>
                {item.label}
              </Chip>
            ))}
          </div>
        </div>
      </div>

      {fetching.isPending && !payload && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => <TaskTileSkeleton key={index} />)}
        </div>
      )}

      {!fetching.isPending && !data.length && (
        payload?.data.length ? <TasksFilteredEmpty /> : <TasksEmpty />
      )}

      {data.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((task) => <TaskTile key={task.id} task={task} />)}
        </div>
      )}

      {payload?.meta.hasNextPage && (
        <Button
          background="default"
          disabled={loadingMore}
          withSpinner={true}
          isLoading={loadingMore}
          onClick={() => tasksMore(ctx)}
          className="mx-auto h-10 px-5 text-sm font-semibold"
        >
          {translate["tasks.more"]()}
        </Button>
      )}
    </div>
  )
}, "Tasks")
