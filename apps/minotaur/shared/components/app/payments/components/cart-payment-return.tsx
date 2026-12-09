import { reatomComponent } from "@reatom/npm-react"
import { clsx } from "cnfast"
import { Link } from "@/shared/components/config/link/link"
import { translate } from "@/shared/locales/helpers"
import { cartPaymentReturnAtom, type CartPaymentResult } from "../models/cart-return.model"

const TONE: Record<CartPaymentResult, string> = {
  success: "border-green-500/20 bg-green-500/10",
  pending: "border-amber-500/20 bg-amber-500/10",
  failed: "border-red/20 bg-red/10",
  refunded: "border-violet-500/20 bg-violet-500/10",
}

const TITLE: Record<CartPaymentResult, () => string> = {
  success: () => translate["payments.cart.success.title"](),
  pending: () => translate["payments.cart.pending.title"](),
  failed: () => translate["payments.cart.failed.title"](),
  refunded: () => translate["payments.cart.refunded.title"](),
}

const DESCRIPTION: Record<CartPaymentResult, () => string> = {
  success: () => translate["payments.cart.success.description"](),
  pending: () => translate["payments.cart.pending.description"](),
  failed: () => translate["payments.cart.failed.description"](),
  refunded: () => translate["payments.cart.refunded.description"](),
}

export const CartPaymentReturn = reatomComponent(({ ctx }) => {
  const payment = ctx.spy(cartPaymentReturnAtom)
  if (!payment) return null

  return (
    <output
      className={clsx(
        "flex flex-col gap-2 rounded-xl border p-3",
        "sm:flex-row sm:items-center sm:justify-between",
        TONE[payment.status],
      )}
    >
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold text-neutral-50">
          {TITLE[payment.status]()}
        </span>
        <span className="text-xs text-neutral-300">
          {DESCRIPTION[payment.status]()}
        </span>
        {payment.orderId && (
          <span className="text-[11px] font-medium text-neutral-400">
            {translate["payments.cart.order"]({ id: payment.orderId })}
          </span>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {payment.orderId && (
          <Link
            href={`/store/order/${payment.orderId}`}
            className="rounded-lg bg-neutral-800 px-3 py-1.5 text-xs font-semibold
              text-neutral-50 duration-150 hover:bg-neutral-700"
          >
            {translate["payments.cart.open-order"]()}
          </Link>
        )}
        <Link
          href="/store/topup"
          className="rounded-lg bg-neutral-200 px-3 py-1.5 text-xs font-semibold
            text-neutral-950 duration-150 hover:bg-neutral-50"
        >
          {translate["payments.cart.topup"]()}
        </Link>
      </div>
    </output>
  )
}, "CartPaymentReturn")
