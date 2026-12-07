import { logError } from "@/shared/lib/log"
import {
  action, atom, batch, reatomAsync, reatomMap, sleep,
  withAbort, withAssign, withCache, withConcurrency, withDataAtom, withErrorAtom, withStatusesAtom
} from "@reatom/framework"
import { getNews, type PublicNewsParams } from "./news.model"
import { createViewerModel } from "@/shared/models/shared.model"
import { DEFAULT_SOFT_DELAY } from "@/shared/consts"
import { translate } from "@/shared/locales/helpers"

type NewsPayload = ExtractApiData<"getNewsList">["data"]

export const { Component: NewsViewer, inViewAtom: newsStateInView } = createViewerModel({
  name: "news-filter"
})

export const newsAllDataArrAtom = atom((ctx) => Array.from(ctx.spy(newsState.allData).values()))

export const newsState = atom(null, "newsState").pipe(
  withAssign((_, name) => ({
    allOldData: reatomMap<number, NewsPayload["data"][number]>(new Map(), `${name}.allOldData`),
    allData: reatomMap<number, NewsPayload["data"][number]>(new Map(), `${name}.allData`),
    allMeta: atom<Nullable<NewsPayload["meta"]>>(null, `${name}.allMeta`),
    filters: atom(null, `${name}.filters`).pipe(
      withAssign((_, name) => ({
        asc: atom(false, `${name}.asc`),
        searchQuery: atom("", `${name}.seachQuery`).pipe(
          withAssign((_, name) => ({
            onChangeEvent: action(async (ctx, e: React.ChangeEvent<HTMLInputElement>) => {
              newsState.filters.searchQuery(ctx, e.target.value);
              await ctx.schedule(() => sleep(DEFAULT_SOFT_DELAY))
              news.applyFilters(ctx)
            }, `${name}.onChangeEvent`).pipe(
              withConcurrency()
            )
          }))
        ),
        endCursor: atom<Nullable<string>>(null, `${name}.endCursor`)
      }))
    ),
  }))
)

export const news = atom(null, "news").pipe(
  withAssign((_, name) => ({
    applyFilters: action((ctx) => {
      batch(ctx, () => {
        news.reset(ctx)
        news.refetchAll(ctx)
      })
    }, `${name}.applyFilters`),
    reset: action((ctx) => {
      news.fetch.abort(ctx)
      news.fetch.cacheAtom.reset(ctx)
      newsState.allData(ctx, new Map())
      newsState.allOldData(ctx, new Map())
      newsState.allMeta(ctx, null)
      newsState.filters.endCursor(ctx, null)
    }),
    refetchAll: action((ctx) => {
      news.fetch.cacheAtom.reset(ctx)
      news.fetch(ctx)
    }),
    fetch: reatomAsync(async (ctx) => {
      const opts: Partial<PublicNewsParams> = {
        asc: ctx.get(newsState.filters.asc),
        searchQuery: ctx.get(newsState.filters.searchQuery),
        endCursor: ctx.get(newsState.filters.endCursor) ?? undefined
      }

      return await ctx.schedule(() =>
        getNews(opts, { signal: ctx.controller.signal })
      )
    }, {
      name: `${name}.fetch`,
      onFulfill: (ctx, res) => {
        if (!res) return;

        const fresh = res.data.map(d => [d.id, d] as const);
        const old = ctx.get(newsState.allOldData)

        batch(ctx, () => {
          newsState.allData(ctx, new Map([...old, ...fresh]))
          newsState.allMeta(ctx, res.meta)
        })
      },
      onReject: (_, e) => logError(e)
    }).pipe(
      withDataAtom(null),
      withStatusesAtom(),
      withCache({ swr: false }),
      withErrorAtom(),
      withAbort()
    ),
    onIsViewEvent: action((ctx) => {
      const meta = ctx.get(newsState.allMeta)
      if (!meta) return;

      const hasNextPage = meta?.hasNextPage
      if (!hasNextPage) return;

      batch(ctx, () => {
        newsState.allOldData(ctx, ctx.get(newsState.allData))
        newsState.filters.endCursor(ctx, meta.endCursor ?? null)
      })

      news.refetchAll(ctx)
    }, `${name}.onIsViewEvent`)
  }))
)

newsState.filters.asc.onChange((ctx) => {
  news.applyFilters(ctx)
})
newsStateInView.onChange((ctx, state) => state && news.onIsViewEvent(ctx))

export const newsNotFoundTitleAtom = atom((ctx) => {
  const data = ctx.spy(newsState.filters.searchQuery)
  if (data) return translate["news.search-empty"]({ query: data })
  return translate["news.empty"]()
})
