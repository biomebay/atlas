import { reatomComponent } from "@reatom/npm-react"
import { Icon } from "@/shared/ui/icon"
import { Button } from "@/shared/ui/button"
import { Typography } from "@/shared/ui/typography"
import { Avatar } from "@/shared/ui/avatar"
import { ErrorBlock } from "@/shared/ui/error-block"
import { Skeleton } from "@/shared/ui/skeleton"
import { Link } from "@/shared/components/config/link/link"
import { createLink } from "@/shared/components/config/link/link.model"
import { dayjs } from "@/shared/lib/dayjs"
import { translate } from "@/shared/locales/helpers"
import { getLocale } from "@/paraglide/runtime"
import {
  news, newsAllDataArrAtom, newsNotFoundTitleAtom, newsState,
} from "../models/news-list.model"
import type { PublicNewsSingle } from "../models/news.model"

const formatDate = (value: string) => dayjs(value).format("D MMM YYYY")
const formatViews = (value: number) => new Intl.NumberFormat(getLocale()).format(value)

const countLabel = (count: number) => {
  const form = new Intl.PluralRules(getLocale()).select(count)
  const key = `news.count.${form === "one" || form === "few" ? form : "many"}` as keyof typeof translate

  return (translate[key] as unknown as (params: { count: number }) => string)({ count })
}

const Meta = ({ news }: { news: PublicNewsSingle }) => (
  <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-500">
    <span>{formatDate(news.created_at)}</span>
    <span className="flex items-center gap-1">
      <Icon name="sprite:eye" className="size-3.5" />
      {formatViews(news.views)}
    </span>
    <span className="flex items-center gap-1.5">
      <Avatar nickname={news.creator.nickname} url={news.creator.avatar} className="size-5 rounded-md" />
      {news.creator.nickname}
    </span>
  </div>
)

const FeaturedNews = ({ news }: { news: PublicNewsSingle }) => (
  <article className="group grid overflow-hidden rounded-xl bg-neutral-900 lg:h-80 lg:grid-cols-[1.15fr_1fr]">
    <Link
      href={createLink("news", news.id)}
      className="relative block aspect-[16/9] overflow-hidden lg:aspect-auto lg:h-full"
    >
      <img
        src={news.imageUrl}
        alt=""
        loading="eager"
        className="absolute inset-0 h-full w-full object-cover duration-300 group-hover:scale-[1.02]"
      />
      <span className="absolute left-4 top-4 rounded-md bg-green-500/15 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-green-300 backdrop-blur">
        {translate["news.featured"]()}
      </span>
    </Link>
    <div className="flex flex-col justify-between gap-5 p-5 sm:p-6">
      <div className="flex flex-col gap-3">
        <Meta news={news} />
        <Link href={createLink("news", news.id)}>
          <Typography className="text-2xl font-semibold leading-tight text-neutral-50 sm:text-3xl">
            {news.title}
          </Typography>
        </Link>
        <Typography className="line-clamp-3 text-sm leading-relaxed text-neutral-400">
          {news.description}
        </Typography>
      </div>
      <Link href={createLink("news", news.id)} className="w-fit">
        <Button background="white" className="h-10 gap-2 px-4 text-sm font-semibold">
          {translate["news.read-more"]()}
          <Icon name="sprite:arrow-right" className="size-4" />
        </Button>
      </Link>
    </div>
  </article>
)

const NewsTile = ({ news }: { news: PublicNewsSingle }) => (
  <article className="group flex flex-col overflow-hidden rounded-xl bg-neutral-900 duration-150 hover:bg-neutral-800/80">
    <Link href={createLink("news", news.id)} className="block aspect-[16/9] overflow-hidden">
      <img
        src={news.imageUrl}
        alt=""
        loading="lazy"
        className="h-full w-full object-cover duration-300 group-hover:scale-[1.03]"
      />
    </Link>
    <div className="flex flex-1 flex-col gap-2 p-4">
      <Meta news={news} />
      <Link href={createLink("news", news.id)}>
        <Typography className="line-clamp-2 text-lg font-semibold leading-snug text-neutral-50">
          {news.title}
        </Typography>
      </Link>
      <Typography className="line-clamp-2 text-sm leading-relaxed text-neutral-400">
        {news.description}
      </Typography>
      <Link
        href={createLink("news", news.id)}
        className="mt-auto flex items-center gap-1 pt-2 text-sm font-semibold text-neutral-300 duration-150 hover:text-neutral-50"
      >
        {translate["news.read-more"]()}
        <Icon name="sprite:chevron-right" className="size-4" />
      </Link>
    </div>
  </article>
)

const NewsEmpty = reatomComponent(({ ctx }) => {
  const query = ctx.spy(newsState.filters.searchQuery)

  return (
    <div className="flex flex-col items-center gap-3 rounded-xl bg-neutral-900 px-6 py-14 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-neutral-800">
        <Icon name="sprite:search" className="size-5 text-neutral-400" />
      </div>
      <div className="flex flex-col gap-1">
        <Typography className="font-semibold">{ctx.spy(newsNotFoundTitleAtom)}</Typography>
        <Typography color="gray" className="text-sm">
          {query ? translate["news.search-empty-hint"]() : translate["news.empty-hint"]()}
        </Typography>
      </div>
      {query && (
        <Button
          background="default"
          className="h-9 px-4 text-sm font-semibold"
          onClick={() => {
            newsState.filters.searchQuery(ctx, "")
            news.applyFilters(ctx)
          }}
        >
          {translate["news.reset"]()}
        </Button>
      )}
    </div>
  )
}, "NewsEmpty")

const NewsTileSkeleton = () => (
  <div className="flex flex-col overflow-hidden rounded-xl bg-neutral-900">
    <Skeleton className="aspect-[16/9] w-full rounded-none" />
    <div className="flex flex-1 flex-col gap-2 p-4">
      <Skeleton className="h-3 w-32" />
      <Skeleton className="h-5 w-4/5" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="mt-auto h-4 w-24" />
    </div>
  </div>
)

const NewsListSkeleton = () => (
  <div className="flex flex-col gap-4">
    <div className="grid overflow-hidden rounded-xl bg-neutral-900 lg:h-80 lg:grid-cols-[1.15fr_1fr]">
      <Skeleton className="aspect-[16/9] w-full rounded-none lg:aspect-auto lg:h-full" />
      <div className="flex flex-col justify-between gap-5 p-5 sm:p-6">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
        <Skeleton className="h-10 w-32 rounded-xl" />
      </div>
    </div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 3 }).map((_, idx) => <NewsTileSkeleton key={idx} />)}
    </div>
  </div>
)

export const NewsHeader = reatomComponent(({ ctx }) => {
  const data = ctx.spy(newsAllDataArrAtom)
  const pending = ctx.spy(news.fetch.statusesAtom).isPending

  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-col gap-1.5">
        <Typography className="text-3xl font-semibold">{translate["news.heading"]()}</Typography>
        <Typography color="gray" className="text-sm">{translate["news.subtitle"]()}</Typography>
      </div>
      {!pending && data.length > 0 && (
        <span className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-semibold text-neutral-400">
          {countLabel(data.length)}
        </span>
      )}
    </div>
  )
}, "NewsHeader")

export const NewsList = reatomComponent(({ ctx }) => {
  const pending = ctx.spy(news.fetch.statusesAtom).isPending
  const error = ctx.spy(news.fetch.errorAtom)
  const data = ctx.spy(newsAllDataArrAtom)

  if (error) return <ErrorBlock title={error.message} />
  if (pending && data.length === 0) return <NewsListSkeleton />
  if (data.length === 0) return <NewsEmpty />

  const [featured, ...rest] = data

  return (
    <div className="flex flex-col gap-4">
      <FeaturedNews news={featured} />
      {rest.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rest.map((item) => <NewsTile key={item.id} news={item} />)}
        </div>
      )}
    </div>
  )
}, "NewsList")
