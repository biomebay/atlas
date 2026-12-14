import { reatomComponent, useUpdate } from "@reatom/npm-react";
import { playerActivity, type PlayerActivityPayload } from "../models/activity.model";
import { Skeleton } from "@/shared/ui/skeleton";
import { Typography } from "@/shared/ui/typography"
import { pageState } from "@/shared/models/page-context.model";
import { expImage } from "@/shared/consts/images";
import { atom, onConnect, sleep } from "@reatom/framework";
import { playerState } from "../models/player.model";
import { translate } from "@/shared/locales/helpers";
import { Dialog, DialogTitle } from "@ark-ui/react/dialog";
import { Portal } from "@ark-ui/react/portal";
import { dialogVariant } from "@/shared/ui/dialog";
import { ErrorBlock } from "@/shared/ui/error-block";
import { serverName } from "@/shared/lib/server-name";
import { CardWithBorder } from "@/shared/ui/card-with-border";
import { Icon } from "@/shared/ui/icon";
import { Link } from "@/shared/components/config/link/link";
import { squaremapHash } from "../models/squaremap";
import { toast } from "sonner";
import { getLocale } from "@/paraglide/runtime";
import { formatLastSeen } from "@/shared/lib/last-seen";

export type PlayerLocationData = {
  world: string
  x: number
  y: number
  z: number
  customLocation: string | null
}

export const PlayerLocationSkeleton = () => (
  <div className="flex flex-col gap-3 w-full">
    <Skeleton className="h-5 w-40" />
    <div className="grid grid-cols-3 gap-2 w-full">
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
    <Skeleton className="h-9 w-full" />
  </div>
)

const locationActionClass = `
  flex h-9 items-center gap-1.5 rounded-lg bg-neutral-800 px-3
  text-sm font-medium text-neutral-300 duration-150
  hover:bg-neutral-700 hover:text-neutral-50
`

const axisNames = ["x", "y", "z"] as const

export const PlayerLocationContent = ({ data, server }: { data: PlayerLocationData, server: string }) => {
  const coords = [data.x, data.y, data.z].map(Math.round)

  const copyCoordinates = () => {
    navigator.clipboard
      .writeText(coords.join(" "))
      .then(() => toast.success(translate["shared.copy.success"]()))
      .catch((e) => console.error("COPY_LOCATION", e))
  }

  return (
    <div className="flex flex-col gap-3 w-full">
      <div className="flex items-center justify-between gap-2 w-full">
        <Typography className="text-sm text-neutral-400">
          {translate["player.activity.world"]()} <span className="text-neutral-50">{data.world}</span>
        </Typography>
        {data.customLocation && (
          <span className="truncate rounded-md bg-green-500/10 px-2 py-0.5 text-xs text-green-400">
            {data.customLocation}
          </span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2 w-full">
        {axisNames.map((axis, index) => (
          <div key={axis} className="flex flex-col gap-0.5 rounded-lg bg-neutral-800/60 px-3 py-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
              {axis}
            </span>
            <span className="font-mono text-lg font-semibold text-neutral-50">
              {coords[index]}
            </span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 w-full">
        <button type="button" onClick={copyCoordinates} data-sound="copy" className={locationActionClass}>
          <Icon name="sprite:copy" className="size-4" />
          {translate["shared.copy.button"]()}
        </button>
        {server.toLowerCase() !== "lobby" && (
          <Link href={`/map/${server}${squaremapHash(data)}`} className={locationActionClass}>
            <Icon name="sprite:map" className="size-4" />
            {translate["map.goTo"]()}
          </Link>
        )}
      </div>
    </div>
  )
}

const PlayerLocation = reatomComponent<{ nickname: string, server: string }>(({ ctx, nickname, server }) => {
  useUpdate((ctx) => playerActivity.location.fetch(ctx, nickname), [nickname]);

  if (!ctx.spy(pageState.isClientside)) return <PlayerLocationSkeleton />

  const error = ctx.spy(playerActivity.location.fetch.errorAtom)
  if (error) return <ErrorBlock title={error.message} />

  const data = ctx.spy(playerActivity.location.fetch.dataAtom);
  if (!data) return <PlayerLocationSkeleton />

  return <PlayerLocationContent data={data} server={server} />
}, "PlayerLocation")

const openAtom = atom(false);

const serverTriggerClass = `
  flex w-full items-center gap-1.5 overflow-x-auto rounded-lg py-1 -my-1
  text-sm font-semibold text-neutral-400 duration-150
  hover:text-neutral-50
`

const PlayerServer = reatomComponent(({ ctx }) => {
  const { server, nickname } = ctx.get(playerActivity.online.fetch.dataAtom) as Extract<PlayerActivityPayload, { type: "online" }>
  const isLobby = server.toLowerCase() === "lobby"

  return (
    <Dialog.Root open={ctx.spy(openAtom)} onOpenChange={v => openAtom(ctx, v.open)}>
      {isLobby ? (
        <Typography className="text-neutral-400 font-semibold text-sm">
          {translate["player.activity.server"]()} <span className="text-neutral-50">{serverName(server)}</span>
        </Typography>
      ) : (
        <Dialog.Trigger className={serverTriggerClass}>
          <Icon name="sprite:map" className="size-4 shrink-0" />
          <span>
            {translate["player.activity.server"]()} <span className="text-neutral-50">{serverName(server)}</span>
          </span>
        </Dialog.Trigger>
      )}
      <Portal>
        <Dialog.Backdrop className={dialogVariant.backdrop()} />
        <Dialog.Positioner className={dialogVariant.positioner()}>
          <Dialog.Content className={dialogVariant.content("overflow-hidden max-w-md")}>
            <DialogTitle>{translate["player.activity.location"]()}</DialogTitle>
            <PlayerLocation nickname={nickname} server={server} />
            <Dialog.CloseTrigger />
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}, "PlayerLocation")

onConnect(playerActivity.online.fetch.dataAtom, async (ctx) => {
  while (ctx.isConnected()) {
    await playerActivity.online.fetch.retry(ctx).catch(() => { })
    await ctx.schedule(() => sleep(60000))
  }
})

const playerActivityCardClass = "flex flex-col gap-2 p-4"

const PlayerActivitySkeleton = () => (
  <CardWithBorder className="w-full" contentClassName={playerActivityCardClass}>
    <Skeleton className="h-7 w-24" />
  </CardWithBorder>
)

export const PlayerActivity = reatomComponent(({ ctx }) => {
  const nickname = ctx.spy(playerState.nickname);

  useUpdate((ctx) => {
    if (!nickname) return;
    playerActivity.online.fetch(ctx, nickname)
  }, [nickname])

  const data = ctx.spy(playerActivity.online.fetch.dataAtom);

  if (!ctx.spy(pageState.isClientside) || !nickname || !data || data.nickname !== nickname) {
    return <PlayerActivitySkeleton />
  }

  const isOnline = data.type === 'online'
  const locale = getLocale()
  const lastSeen = isOnline
    ? null
    : formatLastSeen(data.issued_date, locale, Date.now(), {
      prefix: (when) => translate["player.activity.last-seen.prefix"]({ when }),
      never: translate["player.activity.last-seen.never"](),
      justNow: translate["player.activity.last-seen.just-now"](),
      month: translate["player.activity.last-seen.month"](),
      longAgo: translate["player.activity.last-seen.long-ago"](),
    })
  const lastSeenTitle = !isOnline && data.issued_date
    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(data.issued_date))
    : undefined

  return (
    <CardWithBorder className="w-full" contentClassName={playerActivityCardClass}>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          {isOnline && <img src={expImage} alt="" width={22} height={22} />}
          <Typography className="font-semibold text-lg">
            {isOnline
              ? translate["player.activity.online"]()
              : translate["player.activity.offline"]()
            }
          </Typography>
        </div>
        {lastSeen && (
          <Typography color="gray" className="text-xs" title={lastSeenTitle}>
            {lastSeen}
          </Typography>
        )}
      </div>
      {isOnline && <PlayerServer />}
    </CardWithBorder>
  )
}, "PlayerActivity")
