import { For, onCleanup, onMount, Show } from "solid-js";
import { env } from "@/shared/env";
import { translate } from "@/shared/locales/helpers";
import { appState } from "@/shared/models/app.model";
import { Link } from "@/shared/components/link";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { Typography } from "@/shared/ui/typography";
import { newsList, type NewsItem } from "../(models)/news.model";
import { useAtomAccessor } from "@/shared/lib/utils";
import {
  BlockControls, BlockSubtitle, BlockTitle, useBlockHidden
} from "@/shared/components/edit/section-block";
import { reatomComponent } from "@/shared/lib/reatom";

const APP_URL = env.VITE_APP_URL

const formatDate = (value: string, locale: string) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(date)
}

const NewsCard = (props: { item: NewsItem }) => {
  const locale = useAtomAccessor(appState.locale)

  return (
    <Link
      href={`${APP_URL}/news/${props.item.id}`}
      target="_blank"
      rel="noreferrer"
      class="group flex flex-col overflow-hidden transparent-achievement-panel"
      data-v2-card
      data-v2-reveal
    >
      <div class="relative aspect-video w-full overflow-hidden bg-neutral-900" data-v2-card-media>
        <Show when={props.item.imageUrl}>
          {(src) => (
            <img
              src={src()}
              alt=""
              loading="lazy"
              width={640}
              height={360}
              class="h-full w-full object-cover brightness-75"
            />
          )}
        </Show>
      </div>
      <div class="flex flex-1 flex-col gap-2 p-4">
        <time class="text-xs text-neutral-400" dateTime={props.item.created_at}>
          {formatDate(props.item.created_at, locale())}
        </time>
        <Typography color="white" class="line-clamp-2 text-lg leading-6">
          {props.item.title}
        </Typography>
        <Show when={props.item.description}>
          <Typography color="gray" class="line-clamp-3 text-sm leading-5">
            {props.item.description}
          </Typography>
        </Show>
        <span class="mt-auto pt-2 text-sm text-green-400 underline-offset-4 group-hover:underline">
          {translate["news.read"]()}
        </span>
      </div>
    </Link>
  )
}

const NewsSkeleton = () => (
  <div class="flex flex-col gap-2 transparent-achievement-panel p-2">
    <Skeleton class="aspect-video w-full" />
    <Skeleton class="mt-2 h-3 w-1/3" />
    <Skeleton class="h-5 w-full" />
    <Skeleton class="h-5 w-2/3" />
  </div>
)

export const NewsSection = reatomComponent(({ ctx }) => {
  const items = useAtomAccessor(newsList.dataAtom)
  const statuses = useAtomAccessor(newsList.statusesAtom)
  const error = useAtomAccessor(newsList.errorAtom)

  onMount(() => {
    if (!statuses().isPending) {
      newsList(ctx)
    }
  })

  onCleanup(() => {
    newsList.abort(ctx)
  })

  const isLoading = () => statuses().isPending || !statuses().isEverPending
  const isEmpty = () => !isLoading() && !error() && items().length === 0

  const hidden = useBlockHidden("news")
  if (hidden()) return null

  return (
    <div id="news" class="section-edge relative flex w-full flex-col items-center py-16 sm:py-20 lg:py-28">
      <div class="responsive z-1 flex flex-col gap-6 sm:gap-8">
        <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div class="flex flex-col gap-1" data-v2-reveal>
            <BlockTitle
              id="news"
              fallback={translate["news.title"]()}
              class="text-xl sm:text-3xl lg:text-4xl"
            />
            <BlockSubtitle
              id="news"
              fallback={translate["news.subtitle"]()}
              class="text-sm sm:text-base"
            />
            <BlockControls id="news" />
          </div>
          <Link
            href={`${APP_URL}/news`}
            target="_blank"
            rel="noreferrer"
            class="w-fit text-sm text-green-400 underline underline-offset-4 hover:text-green-300"
          >
            {translate["news.action"]()}
          </Link>
        </div>
        <Show
          when={!isLoading()}
          fallback={
            <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <NewsSkeleton />
              <NewsSkeleton />
              <NewsSkeleton />
            </div>
          }
        >
          <Show
            when={!error()}
            fallback={
              <div class="flex flex-col items-center gap-3 transparent-achievement-panel p-6 text-center">
                <Typography color="gray" class="text-sm sm:text-base">
                  {translate["news.error"]()}
                </Typography>
                <Button onClick={() => newsList(ctx)} class="px-6">
                  <Typography color="white" class="text-sm">
                    {translate["news.retry"]()}
                  </Typography>
                </Button>
              </div>
            }
          >
            <Show
              when={!isEmpty()}
              fallback={
                <div class="transparent-achievement-panel p-6 text-center">
                  <Typography color="gray" class="text-sm sm:text-base">
                    {translate["news.empty"]()}
                  </Typography>
                </div>
              }
            >
              <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <For each={items()}>
                  {(item) => <NewsCard item={item} />}
                </For>
              </div>
            </Show>
          </Show>
        </Show>
      </div>
    </div>
  )
}, "NewsSection")
