import { reatomComponent } from "@reatom/npm-react"
import { Button } from "@/shared/ui/button"
import { Icon } from "@/shared/ui/icon"
import { tv } from "tailwind-variants"
import {
  isIdentityAtom, player,
  playerState, type PlayerRatePayload
} from "../models/player.model"
import { navigate } from "vike/client/router"
import { Skeleton } from "@/shared/ui/skeleton"
import { pageState } from "@/shared/models/page-context.model"

const rateButtonVariant = tv({
  slots: {
    base: `group inline-flex h-10 items-center gap-1.5 rounded-full border px-3
      text-sm font-semibold tabular-nums duration-150 transition-colors`,
    child: "size-4 duration-150",
  },
  variants: {
    state: {
      unrated: {
        base: "border-transparent bg-neutral-800 text-neutral-100 hover:bg-neutral-700",
        child: "fill-none text-neutral-300 group-hover:text-red",
      },
      rated: {
        base: `border-red/60 bg-red text-white shadow-[0_0_18px_-6px_var(--color-red)]
          hover:bg-red/90`,
        child: "fill-white text-white",
      },
      self: {
        base: "border-transparent bg-neutral-800 text-neutral-100 hover:bg-neutral-700",
        child: "fill-none text-neutral-300 group-hover:text-red",
      },
    },
  }
})

type RateButtonProps = PlayerRatePayload & {
  nickname: string
  self?: boolean
}

type RateButtonState = "self" | "rated" | "unrated"

const rateButtonState = ({ self, isRated }: { self?: boolean, isRated?: boolean }): RateButtonState => {
  if (self) return "self"
  if (isRated) return "rated"
  return "unrated"
}

const RateButton = reatomComponent<RateButtonProps>(({ ctx, count, nickname, isRated, self }) => {
  const state = rateButtonState({ self, isRated })
  const dataState = self ? "filled" : state
  const { base, child } = rateButtonVariant({ state })
  const isPending = ctx.spy(player.rate.submit.statusesAtom).isPending

  return (
    <Button
      data-state={dataState}
      disabled={isPending}
      aria-pressed={self ? undefined : isRated}
      onClick={() =>
        self
          ? navigate(`/player/${nickname}/rates`)
          : player.rate.submit(ctx, nickname)
      }
      className={base()}
    >
      {isPending
        ? <Icon name="sprite:loader-2" className={`${child()} animate-spin`} />
        : <Icon name="sprite:heart" className={child()} />}
      <span className="text-center">{count}</span>
      {self && <Icon name="sprite:chevron-right" className="size-3.5 text-neutral-500" />}
    </Button>
  )
}, "RateButton")

export const Rate = reatomComponent(({ ctx }) => {
  const nickname = ctx.spy(playerState.nickname);

  if (ctx.spy(pageState.isClientside) && !nickname) {
    return <Skeleton className="h-10 w-24" />
  }

  const rate = ctx.spy(playerState.rate)
  if (!rate || !nickname) return null;

  return (
    <RateButton
      {...rate}
      nickname={nickname}
      self={ctx.spy(isIdentityAtom)}
    />
  )
}, "Rate")
