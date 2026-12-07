import { reatomComponent } from "@reatom/npm-react"
import { Typography } from "@/shared/ui/typography"
import { Icon } from "@/shared/ui/icon"
import { Link } from "@/shared/components/config/link/link"
import { belkoinImage, charismImage } from "@/shared/consts/images"
import { translate } from "@/shared/locales/helpers"
import { balanceState } from "../models/balance.model"
import { WalletServerSelect } from "./server-select"
import type { Atom } from "@reatom/framework"
import { Skeleton } from "@/shared/ui/skeleton"
import { getFromDictionary } from "@/shared/models/app/utils"
import { balance } from "../models/balance.model"
import { BalanceValue } from "./balance-value"

type WalletCurrencyProps = {
  wallet: "BELKOIN" | "CHARISM"
  atom: Atom<number>
  image: string
  hint: string
  serverScoped?: boolean
}

const WalletCurrency = reatomComponent<WalletCurrencyProps>(({
  ctx, wallet, atom, image, hint, serverScoped = false
}) => {
  const isFirstPending = ctx.spy(balance.fetch.statusesAtom).isFirstPending
  const serverUnavailable = serverScoped && !ctx.spy(balanceState.serverAvailable)

  const value = ctx.spy(atom)
  const badge = serverScoped
    ? ctx.spy(balanceState.targetServer) : translate["wallet.global"]()

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <div className="flex items-center gap-2">
        <img src={image} alt={wallet} className="size-7 shrink-0" />
        <Typography className="truncate text-sm font-semibold text-neutral-200">
          {getFromDictionary(ctx, wallet)}
        </Typography>
        <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px]
          font-semibold tracking-wide text-neutral-400 capitalize">
          {badge}
        </span>
      </div>
      <div className="flex min-h-10 items-center">
        {isFirstPending && <Skeleton className="h-9 w-32" />}
        {!isFirstPending && serverUnavailable && (
          <Typography className="text-sm text-neutral-400">
            {translate["player.balance.server_unavailable"]()}
          </Typography>
        )}
        {!isFirstPending && !serverUnavailable && (
          <BalanceValue
            value={value}
            className="text-3xl font-semibold text-neutral-50"
          />
        )}
      </div>
      <Typography className="text-xs text-neutral-500">
        {hint}
      </Typography>
    </div>
  )
}, "WalletCurrency")

const CARDS = [
  {
    wallet: "BELKOIN",
    atom: balanceState.belkoinBalance,
    image: belkoinImage,
    hint: "wallet.hint.belkoin"
  },
  {
    wallet: "CHARISM",
    atom: balanceState.charismBalance,
    image: charismImage,
    hint: "wallet.hint.charism",
    serverScoped: true
  },
] as const

export const WalletView = () => {
  return (
    <div className="flex flex-col h-full gap-6 w-full">
      <div className="flex flex-col gap-1">
        <Typography className="text-2xl font-semibold sm:text-3xl">
          {translate["wallet.title"]()}
        </Typography>
        <Typography className="max-w-2xl text-sm text-neutral-400">
          {translate["wallet.description"]()}
        </Typography>
      </div>
      <section className="flex w-full flex-col gap-5 rounded-xl bg-neutral-900 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
            {translate["wallet.label"]()}
          </span>
          <div className="flex items-center gap-3">
            <WalletServerSelect />
            <Link
              href="/store"
              className="flex items-center gap-1 text-xs font-semibold
                text-green-400 duration-150 hover:text-green-300"
            >
              {translate["home.balance.to_store"]()}
              <Icon name="sprite:arrow-right" className="size-4" />
            </Link>
          </div>
        </div>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-stretch sm:gap-6">
          <WalletCurrency {...CARDS[0]} hint={translate[CARDS[0].hint]()} />
          <div className="h-px w-full shrink-0 bg-neutral-800 sm:h-auto sm:w-px" />
          <WalletCurrency {...CARDS[1]} hint={translate[CARDS[1].hint]()} />
        </div>
      </section>
    </div>
  )
}
