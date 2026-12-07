import { reatomComponent } from "@reatom/npm-react"
import { atom } from "@reatom/framework"
import { tv } from "tailwind-variants"
import { Avatar } from "@/shared/ui/avatar"
import { Button } from "@/shared/ui/button"
import { CardWithBorder } from "@/shared/ui/card-with-border"
import { Icon } from "@/shared/ui/icon"
import { Link } from "@/shared/components/config/link/link"
import { createLink } from "@/shared/components/config/link/link.model"
import { Typography } from "@/shared/ui/typography"
import { Skeleton } from "@/shared/ui/skeleton"
import { ErrorBlock } from "@/shared/ui/error-block"
import { BackButton } from "@/shared/ui/back-button"
import { currentUserState } from "@/shared/models/current-user/index.model"
import { userState } from "@/shared/models/app/index.model"
import { pageState } from "@/shared/models/page-context.model"
import { dayjs } from "@/shared/lib/dayjs"
import { translate } from "@/shared/locales/helpers"
import { buildAuthRedirect } from "@/shared/lib/auth-redirect"
import { player } from "../models/player.model"

type RateUser = ExtractApiData<"getRateListByNickname">["data"]["data"][number]

const LIST_GRID = "grid grid-cols-1 gap-2.5 sm:grid-cols-2"

const voterCardVariant = tv({
  base: `group flex min-w-0 items-center gap-3 rounded-xl border bg-neutral-900 p-3
    duration-150 hover:border-neutral-700 hover:bg-neutral-800`,
  variants: {
    self: {
      true: "border-green-500/40",
      false: "border-neutral-800/80"
    }
  },
  defaultVariants: {
    self: false
  }
})

const ratesNicknameAtom = atom((ctx) => ctx.spy(pageState.routeParams).nickname ?? "")

const ratesPendingAtom = atom((ctx) =>
  !ctx.spy(pageState.isClientside) || ctx.spy(player.rate.fetchList.statusesAtom).isPending
)

const ratesRowsAtom = atom((ctx) =>
  ctx.spy(player.rate.fetchList.dataAtom)?.data ?? []
)

const ratesCountAtom = atom((ctx) =>
  ctx.spy(player.rate.fetchList.dataAtom)?.meta.count ?? 0
)

const ratesLatestAtom = atom((ctx) => {
  const rows = ctx.spy(ratesRowsAtom)
  const latest = rows.reduce<Nullable<RateUser>>((acc, row) =>
    !acc || dayjs(row.created_at).isAfter(dayjs(acc.created_at)) ? row : acc, null)

  return latest ? dayjs(latest.created_at).fromNow() : "—"
})

const ratesIsOwnAtom = atom((ctx) => {
  const current = ctx.spy(currentUserState)?.nickname
  const nickname = ctx.spy(ratesNicknameAtom)

  return Boolean(current && nickname && current.toLowerCase() === nickname.toLowerCase())
})

const RatesTopBar = reatomComponent(({ ctx }) => {
  const nickname = ctx.spy(ratesNicknameAtom)

  return (
    <div className="flex items-center gap-2">
      <BackButton href={createLink("player", nickname)} />
      <Typography className="text-sm text-neutral-500">
        {translate["ratings.rates.profile"]()}
      </Typography>
    </div>
  )
}, "RatesTopBar")

const RatesSummary = reatomComponent(({ ctx }) => {
  const nickname = ctx.spy(ratesNicknameAtom)
  const count = ctx.spy(ratesCountAtom)
  const latest = ctx.spy(ratesLatestAtom)
  const pending = ctx.spy(ratesPendingAtom)
  const isAuthed = ctx.spy(userState.isAuthed)
  const isOwn = ctx.spy(ratesIsOwnAtom)

  const description = isOwn
    ? translate["ratings.rates.summary.description-own"]()
    : translate["ratings.rates.summary.description"]()

  return (
    <CardWithBorder contentClassName="p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl
          bg-green-500/15 text-green-400 sm:size-12">
          <Icon name="sprite:heart" className="size-5 fill-green-500/30 sm:size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <Typography className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
            {translate["ratings.rates.summary.eyebrow"]()}
          </Typography>
          <h1 className="truncate text-xl font-bold text-neutral-50 sm:text-2xl">
            {translate["ratings.rates.voters"]({ nickname })}
          </h1>
          <Typography className="mt-0.5 text-sm text-neutral-400">
            {description}
          </Typography>
        </div>
        <Link
          href={createLink("player", nickname)}
          className="hidden shrink-0 items-center gap-1.5 rounded-xl bg-neutral-800 px-3 py-2
            text-xs font-semibold text-neutral-200 duration-150 hover:bg-neutral-700 sm:flex"
        >
          {translate["ratings.rates.profile-action"]()}
          <Icon name="sprite:arrow-right" className="size-3.5" />
        </Link>
      </div>
      {isAuthed && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-neutral-800 p-2.5">
            <Typography className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
              {translate["ratings.rates.summary.total"]()}
            </Typography>
            {pending
              ? <Skeleton className="mt-1.5 h-6 w-8" />
              : (
                <Typography className="mt-0.5 text-lg font-semibold text-neutral-50">
                  {count}
                </Typography>
              )}
          </div>
          <div className="min-w-0 rounded-lg bg-neutral-800 p-2.5">
            <Typography className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
              {translate["ratings.rates.summary.latest"]()}
            </Typography>
            {pending
              ? <Skeleton className="mt-1.5 h-5 w-24 max-w-full" />
              : (
                <Typography className="mt-0.5 truncate text-sm font-semibold text-neutral-100">
                  {latest}
                </Typography>
              )}
          </div>
        </div>
      )}
    </CardWithBorder>
  )
}, "RatesSummary")

const RatesListTitle = () => (
  <div className="flex items-center justify-between gap-2 px-1">
    <Typography className="text-sm font-semibold text-neutral-100">
      {translate["ratings.rates.list-title"]()}
    </Typography>
    <Typography className="text-xs text-neutral-500">
      {translate["ratings.rates.sort-recent"]()}
    </Typography>
  </div>
)

const VoterCard = reatomComponent<RateUser>(({ ctx, initiator, avatar, created_at }) => {
  const currentNickname = ctx.spy(currentUserState)?.nickname
  const isSelf = currentNickname?.toLowerCase() === initiator.toLowerCase()
  const ratedAt = dayjs(created_at).fromNow()

  return (
    <Link
      href={createLink("player", initiator)}
      className={voterCardVariant({ self: isSelf })}
    >
      <Avatar nickname={initiator} url={avatar} className="size-12 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <Typography className="truncate text-sm font-semibold">{initiator}</Typography>
          {isSelf && (
            <span className="shrink-0 rounded bg-green-500/15 px-1.5 py-0.5
              text-[10px] font-semibold uppercase text-green-400">
              {translate["ratings.rates.you"]()}
            </span>
          )}
        </div>
        <Typography
          color="gray"
          className="truncate text-xs"
          title={dayjs(created_at).format("DD.MM.YYYY HH:mm")}
        >
          {translate["ratings.rates.rated-at"]({ date: ratedAt })}
        </Typography>
      </div>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full
        bg-green-500/10 text-green-400 duration-150 group-hover:bg-green-500/15">
        <Icon name="sprite:heart" className="size-4 fill-green-500/50" />
      </span>
    </Link>
  )
}, "VoterCard")

const RatesListSkeleton = () => (
  <>
    <div className="flex items-center justify-between gap-2 px-1">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-3 w-28" />
    </div>
    <div className={LIST_GRID}>
      {Array.from({ length: 4 }).map((_, idx) => (
        <div
          key={idx}
          className="flex min-w-0 items-center gap-3 rounded-xl border
            border-neutral-800/80 bg-neutral-900 p-3"
        >
          <Skeleton className="size-12 shrink-0 rounded-lg" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-32 max-w-full" />
            <Skeleton className="h-3 w-24 max-w-full" />
          </div>
          <Skeleton className="size-8 shrink-0 rounded-full" />
        </div>
      ))}
    </div>
  </>
)

const RatesGuest = reatomComponent(({ ctx }) => {
  const nickname = ctx.spy(ratesNicknameAtom)
  const urlParsed = ctx.spy(pageState.urlParsed)
  const fallbackPath = `${createLink("player", nickname)}/rates`
  const href = buildAuthRedirect(urlParsed?.pathname ?? fallbackPath, urlParsed?.searchOriginal)

  return (
    <CardWithBorder contentClassName="flex flex-col items-center gap-3 p-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-green-500/15 text-green-400">
        <Icon name="sprite:heart" className="size-7" />
      </span>
      <div className="flex flex-col gap-1">
        <Typography className="text-lg font-semibold text-neutral-50">
          {translate["ratings.rates.auth-title"]()}
        </Typography>
        <Typography color="gray" className="max-w-sm text-sm">
          {translate["ratings.rates.auth"]({ nickname })}
        </Typography>
      </div>
      <Link
        href={href}
        className="rounded-xl bg-neutral-50 px-4 py-2 text-sm font-semibold
          text-neutral-950 duration-150 hover:bg-neutral-200"
      >
        {translate["ratings.rates.auth-action"]()}
      </Link>
    </CardWithBorder>
  )
}, "RatesGuest")

const RatesEmpty = reatomComponent(({ ctx }) => {
  const nickname = ctx.spy(ratesNicknameAtom)
  const isOwn = ctx.spy(ratesIsOwnAtom)

  const hint = isOwn
    ? translate["ratings.rates.empty-hint-own"]()
    : translate["ratings.rates.empty-hint"]({ nickname })

  return (
    <CardWithBorder contentClassName="flex flex-col items-center gap-3 p-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-green-500/10 text-green-400">
        <Icon name="sprite:heart" className="size-7" />
      </span>
      <div className="flex flex-col gap-1">
        <Typography className="text-lg font-semibold text-neutral-50">
          {translate["ratings.rates.empty"]()}
        </Typography>
        <Typography color="gray" className="max-w-sm text-sm">
          {hint}
        </Typography>
      </div>
      {!isOwn && (
        <Link
          href={createLink("player", nickname)}
          className="rounded-xl bg-green-700 px-4 py-2 text-sm font-semibold
            text-neutral-50 duration-150 hover:bg-green-600"
        >
          {translate["ratings.rates.rate-action"]()}
        </Link>
      )}
    </CardWithBorder>
  )
}, "RatesEmpty")

const RatesError = reatomComponent(({ ctx }) => {
  const nickname = ctx.spy(ratesNicknameAtom)

  return (
    <div className="flex flex-col items-start gap-2">
      <ErrorBlock title={translate["ratings.rates.load-error"]()} raw />
      <Button
        background="default"
        className="h-8 text-xs font-semibold"
        onClick={() => player.rate.refetchAll(ctx, nickname)}
      >
        {translate["shared.retry"]()}
      </Button>
    </div>
  )
}, "RatesError")

const PlayerRatesList = reatomComponent(({ ctx }) => {
  const isAuthed = ctx.spy(userState.isAuthed)
  const pending = ctx.spy(ratesPendingAtom)
  const error = ctx.spy(player.rate.fetchList.errorAtom)
  const rows = ctx.spy(ratesRowsAtom)

  if (!isAuthed) return <RatesGuest />
  if (pending) return <RatesListSkeleton />
  if (error) return <RatesError />
  if (rows.length === 0) return <RatesEmpty />

  return (
    <>
      <RatesListTitle />
      <div className={LIST_GRID}>
        {rows.map((user) => <VoterCard key={user.initiator} {...user} />)}
      </div>
    </>
  )
}, "PlayerRatesList")

export const PlayerRates = reatomComponent(() => (
  <div className="flex w-full flex-col gap-5 pb-28 sm:pb-6">
    <RatesTopBar />
    <RatesSummary />
    <PlayerRatesList />
  </div>
), "PlayerRates")
