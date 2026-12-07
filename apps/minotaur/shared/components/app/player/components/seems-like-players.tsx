import { Skeleton } from "@/shared/ui/skeleton";
import { tv } from "tailwind-variants";
import { Avatar } from "../../../../ui/avatar";
import { reatomComponent, useUpdate } from "@reatom/npm-react";
import { Link } from "@/shared/components/config/link/link";
import { atom } from "@reatom/framework";
import { pageState } from "@/shared/models/page-context.model";
import {
  playerSLP, playerSLPState,
  type SeemsLikePlayer
} from "../models/player-seems-like.model";
import { Icon } from "@/shared/ui/icon"
import { scrollableVariant } from "@/shared/consts/style-variants";
import { translate } from "@/shared/locales/helpers";
import { Tooltip } from '@ark-ui/react/tooltip'
import { Portal } from '@ark-ui/react/portal'
import { createLink } from "@/shared/components/config/link/link.model";
import { ErrorBlock } from "@/shared/ui/error-block";
import { SummaryNumber } from "@/shared/ui/summary-number";
import { Button } from "@/shared/ui/button";
import { Typography } from "@/shared/ui/typography";
import { CardWithBorder } from "@/shared/ui/card-with-border";

const playerSeemsLikePlayersCountAtom = atom((ctx) =>
  ctx.spy(playerSLP.fetch.dataAtom)?.meta.count ?? 0
)

const PlayerSeemsLikeShowToggle = reatomComponent(({ ctx }) => {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <Button
          id="hide-section-seems-like"
          background="default"
          size="headless"
          aria-label={translate["player.seems-like-players.notShow"]()}
          onClick={() => playerSLPState.settings.isShow.toggle(ctx)}
          className="size-8 rounded-lg text-neutral-400 hover:text-neutral-100"
        >
          <Icon name="sprite:x" className="size-4" />
        </Button>
      </Tooltip.Trigger>
      <Portal>
        <Tooltip.Positioner>
          <Tooltip.Content>
            <span className="text-neutral-400 text-md">
              {translate["player.seems-like-players.notShow"]()}
            </span>
          </Tooltip.Content>
        </Tooltip.Positioner>
      </Portal>
    </Tooltip.Root>
  )
}, "PlayerSeemsLikeShowToggle")

const PlayerSeemsLikePlayersCount = reatomComponent(({ ctx }) => {
  if (ctx.spy(playerSLP.fetch.statusesAtom).isPending) {
    return <Skeleton className="h-8 aspect-square" />
  }

  return <SummaryNumber value={ctx.spy(playerSeemsLikePlayersCountAtom)} />
}, "PlayerSeemsLikePlayersCount")

const PlayerSeemsLikePlayersRestore = reatomComponent(({ ctx }) => {
  const title = translate["player.seems-like-players.title"]();

  return (
    <div className="flex items-center justify-start w-full">
      <Button
        background="default"
        className="gap-2 h-8 px-3 font-semibold"
        title={title}
        aria-label={title}
        onClick={() => playerSLPState.settings.isShow.toggle(ctx, true)}
      >
        <Icon name="sprite:eye" className="size-4 text-neutral-400" />
        <Typography className="text-sm text-neutral-400">
          {title}
        </Typography>
      </Button>
    </div>
  )
}, "PlayerSeemsLikePlayersRestore")

export const PlayerSeemsLikePlayers = reatomComponent(({ ctx }) => {
  const isShow = ctx.spy(playerSLPState.settings.isShow);
  if (!isShow) return <PlayerSeemsLikePlayersRestore />;

  return (
    <div className="flex flex-col gap-2 w-full h-full">
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-2">
          <h4 className="text-white font-semibold text-2xl">
            {translate["player.seems-like-players.title"]()}
          </h4>
          <PlayerSeemsLikePlayersCount />
        </div>
        <PlayerSeemsLikeShowToggle />
      </div>
      <PlayerSeemsLikePlayersList />
    </div>
  )
}, "PlayerSeemsLikePlayers")

const seemsLikeListVariant = tv({
  base: `${scrollableVariant()} flex w-full gap-2 overflow-x-auto pb-2 scrollbar-h-2`,
  slots: {
    card: `group flex w-full shrink-0 flex-col items-center gap-2 rounded-xl
     bg-neutral-900 p-2.5 duration-150`,
    avatar: `size-16 shrink-0 rounded-lg`,
    nickname: `w-full truncate text-center text-xs font-semibold text-neutral-100`,
    rate: `rounded-md bg-green-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-green-300`
  }
})

const PlayerSeemsLikePlayersListSkeleton = () => {
  return (
    <div className={seemsLikeListVariant().base()}>
      {Array.from({ length: 8 }).map((_, idx) => (
        <CardWithBorder key={idx} className="w-27 shrink-0">
          <div className={seemsLikeListVariant().card()}>
            <Skeleton className={seemsLikeListVariant().avatar()} />
            <Skeleton className="h-3.5 w-14 max-w-full" />
          </div>
        </CardWithBorder>
      ))}
    </div>
  )
}

const PlayerSeemsLikePlayersEmpty = () => {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed
      border-neutral-800 bg-neutral-900/40 px-4 py-8 text-center">
      <Icon name="sprite:user-circle" className="size-8 text-neutral-600" />
      <Typography className="text-sm font-semibold text-neutral-200">
        {translate["player.seems-like-players.empty.title"]()}
      </Typography>
      <Typography className="text-xs text-neutral-500">
        {translate["player.seems-like-players.empty.description"]()}
      </Typography>
    </div>
  )
}

const PlayerSeemsLikeListItem = ({ nickname, avatar }: SeemsLikePlayer) => {
  return (
    <CardWithBorder className="w-27 shrink-0">
      <Link
        href={createLink("player", nickname)}
        aria-label={nickname}
        className={seemsLikeListVariant().card()}
      >
        <Avatar
          url={avatar}
          nickname={nickname}
          className={seemsLikeListVariant().avatar()}
        />
        <Typography className={seemsLikeListVariant().nickname()}>
          {nickname}
        </Typography>
      </Link>
    </CardWithBorder>
  )
}

const PlayerSeemsLikePlayersList = reatomComponent(({ ctx }) => {
  useUpdate(playerSLP.init, [])

  if (!ctx.spy(pageState.isClientside) || ctx.spy(playerSLP.fetch.statusesAtom).isPending) {
    return <PlayerSeemsLikePlayersListSkeleton />
  }

  const error = ctx.spy(playerSLP.fetch.errorAtom)
  if (error) return <ErrorBlock title={error.message} />

  const data = ctx.spy(playerSLP.fetch.dataAtom)?.data;
  if (!data || data.length === 0) return <PlayerSeemsLikePlayersEmpty />

  return (
    <div className={seemsLikeListVariant().base()}>
      {data.map((player) => <PlayerSeemsLikeListItem key={player.uuid} {...player} />)}
    </div>
  )
}, "PlayerSeemsLikePlayersList")
