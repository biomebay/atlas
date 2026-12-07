import { atom, reatomAsync, withAbort, withDataAtom, withErrorAtom, withStatusesAtom } from "@reatom/framework"
import { client } from "@/shared/lib/client-wrapper"
import { dayjs } from "@/shared/lib/dayjs"
import { logError } from "@/shared/lib/log"

export type TasksPayload = ExtractApiData<"getServerTaskList">["data"]
export type TaskItem = TasksPayload["data"][number]

export type TaskCurrency = "ALL" | "BELKOIN" | "CHARISM"
export type TaskSort = "reward" | "new"

export const taskSearch = atom("", "tasks.search")
export const taskCurrency = atom<TaskCurrency>("ALL", "tasks.currency")
export const taskSort = atom<TaskSort>("reward", "tasks.sort")

async function fetchPage(init: { cursor?: string, signal?: AbortSignal } = {}) {
  return client.get("/server/task/list", {
    signal: init.signal,
    params: { query: init.cursor ? { endCursor: init.cursor } : {} },
  })
}

export const tasksFetch = reatomAsync(async (ctx) => {
  return await ctx.schedule(() => fetchPage({ signal: ctx.controller.signal }))
}, {
  name: "tasks.fetch",
  onReject: (_, error) => logError(error),
}).pipe(
  withAbort(),
  withDataAtom(null),
  withStatusesAtom(),
  withErrorAtom(),
)

export const tasksMore = reatomAsync(async (ctx) => {
  const cursor = ctx.get(tasksFetch.dataAtom)?.meta.endCursor
  if (!cursor) return null

  return await ctx.schedule(() => fetchPage({ cursor, signal: ctx.controller.signal }))
}, {
  name: "tasks.more",
  onFulfill: (ctx, page) => {
    if (!page) return

    const current = ctx.get(tasksFetch.dataAtom)?.data ?? []
    const seen = new Set(current.map((task) => task.id))

    tasksFetch.dataAtom(ctx, (state) => state ? {
      data: [...current, ...page.data.filter((task) => !seen.has(task.id))],
      meta: page.meta,
    } : page)
  },
  onReject: (_, error) => logError(error),
}).pipe(
  withAbort(),
  withStatusesAtom(),
  withErrorAtom(),
)

export const tasksListAtom = atom((ctx) => {
  const payload = ctx.spy(tasksFetch.dataAtom)
  const query = ctx.spy(taskSearch).trim().toLowerCase()
  const currency = ctx.spy(taskCurrency)
  const sort = ctx.spy(taskSort)

  const data = (payload?.data ?? [])
    .filter((task) => currency === "ALL" || task.reward_currency === currency)
    .filter((task) => !query
      || task.title.toLowerCase().includes(query)
      || task.description.toLowerCase().includes(query))

  return sort === "reward"
    ? data.sort((left, right) => right.reward_value - left.reward_value)
    : data.sort((left, right) => dayjs(right.created_at).valueOf() - dayjs(left.created_at).valueOf())
}, "tasks.list")

export const tasksFirstLoadingAtom = atom((ctx) =>
  ctx.spy(tasksFetch.statusesAtom).isPending && !ctx.spy(tasksFetch.dataAtom)
, "tasks.firstLoading")

export const tasksHasAnyAtom = atom((ctx) =>
  (ctx.spy(tasksFetch.dataAtom)?.data.length ?? 0) > 0
, "tasks.hasAny")
