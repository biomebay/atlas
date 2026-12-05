import { reatomComponent } from "@reatom/npm-react"
import { Avatar } from "@/shared/ui/avatar"
import { Button } from "@/shared/ui/button"
import { CardWithBorder } from "@/shared/ui/card-with-border"
import { ErrorBlock } from "@/shared/ui/error-block"
import { Icon } from "@/shared/ui/icon"
import { Link } from "@/shared/components/config/link/link"
import { Skeleton } from "@/shared/ui/skeleton"
import { Typography } from "@/shared/ui/typography"
import { currentUserState } from "@/shared/models/current-user/index.model"
import { PLAYER_GROUPS } from "@/shared/components/app/player/groups"
import { dayjs } from "@/shared/lib/dayjs"
import { buildAuthRedirect } from "@/shared/lib/auth-redirect"
import { getLocale } from "@/paraglide/runtime"
import { translate } from "@/shared/locales/helpers"
import {
  currentRankAtom, isGrandfathered, isUnauthorizedAtom, nextRankAtom,
  progressPercentAtom, rankProgress, ranksFetch, remainingSecondsAtom,
  type Rank, type RanksPayload,
} from "../models/ranks.model"

const RANK_KEYS = ["authentic", "loyal", "arkhont"] as const
type RankKey = typeof RANK_KEYS[number]

const RANK_LABELS: Record<RankKey, string> = {
  authentic: "player.groups.authentic",
  loyal: "player.groups.loyal",
  arkhont: "player.groups.arkhont",
}

const RANK_PERKS: Record<RankKey, string[]> = {
  authentic: [
    "ranks.perks.authentic.1",
    "ranks.perks.authentic.2",
  ],
  loyal: [
    "ranks.perks.loyal.1",
    "ranks.perks.loyal.2",
    "ranks.perks.loyal.3",
  ],
  arkhont: [
    "ranks.perks.arkhont.1",
    "ranks.perks.arkhont.2",
    "ranks.perks.arkhont.3",
  ],
}

const FALLBACK_HOURS: Record<RankKey, number> = {
  authentic: 25,
  loyal: 75,
  arkhont: 200,
}

const message = (key: string) =>
  (translate as unknown as Record<string, () => string>)[key]?.() ?? ""

const isRankKey = (value: string): value is RankKey =>
  (RANK_KEYS as readonly string[]).includes(value)

const rankLabel = (rank: Rank) =>
  isRankKey(rank.key) ? message(RANK_LABELS[rank.key]) : rank.title

const formatHours = (seconds: number) =>
  new Intl.NumberFormat(getLocale(), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(seconds / 3600)

const formatThreshold = (seconds: number) => `${Math.round(seconds / 3600)}`

const formatGranted = (value: string) => dayjs(value).format("D MMM YYYY")

const rankColor = (key: string) =>
  isRankKey(key) ? PLAYER_GROUPS[key].color : PLAYER_GROUPS.default.color

const tierOf = (data: RanksPayload, key: RankKey): Rank => data.ranks.find((rank) => rank.key === key) ?? {
  key,
  title: message(RANK_LABELS[key]),
  playtimeSeconds: FALLBACK_HOURS[key] * 3600,
  earned: false,
  grantedAt: null,
}

const ProgressBar = ({ value, color, label }: {
  value: number
  color: string
  label: string
}) => (
  <div
    role="progressbar"
    aria-valuenow={value}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-label={label}
    className="h-2 w-full overflow-hidden rounded-full bg-neutral-800"
  >
    <div
      className="h-full rounded-full transition-[width] duration-500"
      style={{ width: `${value}%`, backgroundColor: color }}
    />
  </div>
)

const RankBadge = ({ state }: { state: "earned" | "legacy" | "current" | "locked" }) => {
  const config = {
    earned: { label: "ranks.earned", className: "bg-green-500/10 text-green-300" },
    legacy: { label: "ranks.legacy", className: "bg-gold/10 text-gold" },
    current: { label: "ranks.current-badge", className: "bg-green-500/15 text-green-300" },
    locked: { label: "ranks.locked", className: "bg-neutral-800 text-neutral-400" },
  }[state]

  return (
    <span className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${config.className}`}>
      {message(config.label)}
    </span>
  )
}

const PlayerPill = reatomComponent(({ ctx }) => {
  const user = ctx.spy(currentUserState)
  const data = ctx.spy(ranksFetch.dataAtom)
  if (!user) return null

  return (
    <div className="flex items-center gap-3 rounded-xl bg-neutral-900 px-3 py-2">
      <Avatar nickname={user.nickname} url={user.avatar} className="size-9 rounded-lg" />
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-semibold text-neutral-100">{user.nickname}</span>
        {data ? (
          <span className="text-xs text-neutral-500">
            {translate["ranks.played"]({ hours: formatHours(data.playtimeSeconds) })}
          </span>
        ) : (
          <Skeleton className="mt-1 h-3 w-20" />
        )}
      </div>
    </div>
  )
}, "RanksPlayerPill")

const Hero = () => {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex max-w-3xl flex-col gap-1.5">
        <Typography className="text-3xl font-semibold">{translate["ranks.title"]()}</Typography>
        <Typography className="text-sm text-neutral-400">{translate["ranks.subtitle"]()}</Typography>
        <Typography className="text-xs text-neutral-500">{translate["ranks.note"]()}</Typography>
      </div>
      <PlayerPill />
    </div>
  )
}

const CurrentRankCard = reatomComponent(({ ctx }) => {
  const data = ctx.spy(ranksFetch.dataAtom)
  const current = ctx.spy(currentRankAtom)
  const next = ctx.spy(nextRankAtom)
  const percent = ctx.spy(progressPercentAtom)
  const remaining = ctx.spy(remainingSecondsAtom)
  if (!data) return null

  const legacy = current ? isGrandfathered(current, data.playtimeSeconds) : false
  const badge = current ? (legacy ? "legacy" : "earned") : null
  const color = current ? rankColor(current.key) : rankColor(next?.key ?? "authentic")
  const progressLabel = next
    ? translate["ranks.progress-to"]({ rank: rankLabel(next) })
    : translate["ranks.max-rank"]()

  return (
    <CardWithBorder contentClassName="flex flex-col gap-5 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <Typography className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            {translate["ranks.current"]()}
          </Typography>
          <Typography className="text-2xl font-semibold">
            {current ? rankLabel(current) : translate["ranks.no-rank"]()}
          </Typography>
          {badge && <div className="flex"><RankBadge state={badge} /></div>}
          {legacy && current?.grantedAt && (
            <Typography className="text-xs text-neutral-500">
              {translate["ranks.granted-at"]({ date: formatGranted(current.grantedAt) })}
            </Typography>
          )}
        </div>
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-neutral-800">
          <Icon name="sprite:trophy" className="size-6" style={{ color }} />
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
          <span className="text-neutral-300">{progressLabel}</span>
          <span className="font-semibold tabular-nums text-neutral-100">{percent}%</span>
        </div>
        <ProgressBar value={percent} color={color} label={progressLabel} />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
          <span>
            {next
              ? translate["ranks.remaining"]({ hours: formatHours(remaining) })
              : translate["ranks.all-earned"]()}
          </span>
          {data.playtimeSeconds === 0 && !current && (
            <span>{translate["ranks.zero-hint"]()}</span>
          )}
        </div>
      </div>
      <Link href="/" className="w-fit">
        <Button background="positive" className="h-10 px-4 text-sm font-semibold">
          {translate["ranks.cta"]()}
          <Icon name="sprite:arrow-right" className="ml-2 size-4" />
        </Button>
      </Link>
    </CardWithBorder>
  )
}, "RanksCurrentCard")

const TierCard = ({ data, rankKey, currentKey }: {
  data: RanksPayload
  rankKey: RankKey
  currentKey: string | null
}) => {
  const rank = tierOf(data, rankKey)
  const color = rankColor(rankKey)
  const current = currentKey === rankKey
  const legacy = isGrandfathered(rank, data.playtimeSeconds)
  const percent = rank.earned ? 100 : rankProgress(data.playtimeSeconds, rank.playtimeSeconds)
  const state = rank.earned ? (current ? "current" : legacy ? "legacy" : "earned") : "locked"
  const complete = rank.earned || current

  return (
    <CardWithBorder
      className={state === "current" ? "ring-1 ring-green-500/40" : undefined}
      contentClassName="flex h-full flex-col gap-4 p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="h-1 w-10 rounded-full" style={{ backgroundColor: color }} />
          <Typography className="text-lg font-semibold">{message(RANK_LABELS[rankKey])}</Typography>
          <Typography className="text-sm text-neutral-400">
            {formatThreshold(rank.playtimeSeconds)} {translate["ranks.hours"]()}
          </Typography>
        </div>
        <RankBadge state={state} />
      </div>
      <ul className="flex flex-col gap-1.5">
        {RANK_PERKS[rankKey].map((perk) => (
          <li key={perk} className="flex items-start gap-2 text-xs text-neutral-400">
            <Icon
              name={complete ? "sprite:check" : "sprite:lock"}
              className={`mt-0.5 size-3.5 shrink-0 ${complete ? "text-green-400" : "text-neutral-600"}`}
            />
            <span>{message(perk)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col gap-1.5">
        <ProgressBar
          value={percent}
          color={color}
          label={message(RANK_LABELS[rankKey])}
        />
        <div className="flex justify-between text-[11px] text-neutral-500">
          <span>{state === "locked" ? translate["ranks.locked"]() : translate["ranks.earned"]()}</span>
          <span className="tabular-nums">{percent}%</span>
        </div>
      </div>
    </CardWithBorder>
  )
}

const Tiers = reatomComponent(({ ctx }) => {
  const data = ctx.spy(ranksFetch.dataAtom)
  const current = ctx.spy(currentRankAtom)
  if (!data) return null

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <Typography className="text-lg font-semibold">{translate["ranks.tiers-title"]()}</Typography>
        <Typography className="text-sm text-neutral-500">{translate["ranks.tiers-subtitle"]()}</Typography>
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        {RANK_KEYS.map((key) => (
          <TierCard key={key} data={data} rankKey={key} currentKey={current?.key ?? null} />
        ))}
      </div>
    </section>
  )
}, "RanksTiers")

const STEPS = [
  { title: "ranks.how.play-title", text: "ranks.how.play-text" },
  { title: "ranks.how.earn-title", text: "ranks.how.earn-text" },
  { title: "ranks.how.keep-title", text: "ranks.how.keep-text" },
] as const

const HowItWorks = () => (
  <section className="flex flex-col gap-3">
    <Typography className="text-lg font-semibold">{translate["ranks.how-title"]()}</Typography>
    <div className="grid gap-3 sm:grid-cols-3">
      {STEPS.map((step, index) => (
        <div key={step.title} className="flex flex-col gap-2 rounded-xl bg-neutral-900 p-4">
          <span className="flex size-7 items-center justify-center rounded-full bg-green-500/15 text-xs font-semibold text-green-300">
            {index + 1}
          </span>
          <Typography className="text-sm font-semibold text-neutral-100">{message(step.title)}</Typography>
          <Typography className="text-xs leading-relaxed text-neutral-500">{message(step.text)}</Typography>
        </div>
      ))}
    </div>
  </section>
)

const SkeletonBlock = () => (
  <div className="flex flex-col gap-4">
    <div className="flex flex-col gap-2">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-4 w-full max-w-xl" />
      <Skeleton className="h-4 w-2/3 max-w-md" />
    </div>
    <Skeleton className="h-48 rounded-xl" />
    <div className="grid gap-3 lg:grid-cols-3">
      <Skeleton className="h-64 rounded-xl" />
      <Skeleton className="h-64 rounded-xl" />
      <Skeleton className="h-64 rounded-xl" />
    </div>
  </div>
)

const ErrorState = reatomComponent(({ ctx }) => {
  const unauthorized = ctx.spy(isUnauthorizedAtom)
  const pending = ctx.spy(ranksFetch.statusesAtom).isPending

  if (unauthorized) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl bg-neutral-900 px-6 py-14 text-center">
        <Icon name="sprite:lock" className="size-8 text-neutral-600" />
        <Typography className="text-lg font-semibold">{translate["ranks.states.unauthorized"]()}</Typography>
        <Typography color="gray" className="text-sm">{translate["ranks.states.unauthorized-hint"]()}</Typography>
        <Link href={buildAuthRedirect("/ranks", "")} className="mt-1">
          <Button background="positive" className="h-10 px-4 text-sm font-semibold">
            {translate["ranks.states.login"]()}
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <ErrorBlock title={translate["ranks.states.error"]()} />
      <Button
        background="default"
        className="w-fit"
        disabled={pending}
        withSpinner
        isLoading={pending}
        onClick={() => ranksFetch(ctx)}
      >
        {translate["ranks.states.retry"]()}
      </Button>
    </div>
  )
}, "RanksError")

export const Ranks = reatomComponent(({ ctx }) => {
  const data = ctx.spy(ranksFetch.dataAtom)
  const pending = ctx.spy(ranksFetch.statusesAtom).isFirstPending
  const error = ctx.spy(ranksFetch.errorAtom)

  if (!data && error) return (
    <div className="flex flex-col gap-6">
      <Hero />
      <ErrorState />
    </div>
  )

  if (!data || pending) return (
    <div className="flex flex-col gap-6">
      <Hero />
      <SkeletonBlock />
    </div>
  )

  return (
    <div className="flex flex-col gap-6">
      <Hero />
      <CurrentRankCard />
      <Tiers />
      <HowItWorks />
      <Typography className="text-center text-xs text-neutral-500">{translate["ranks.footer"]()}</Typography>
    </div>
  )
}, "Ranks")
