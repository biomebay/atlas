import type { ReactNode } from "react"
import { Link } from "@/shared/components/config/link/link"
import { Button } from "@/shared/ui/button"
import { Typography } from "@/shared/ui/typography"
import { dayjs } from "@/shared/lib/dayjs"
import { translate } from "@/shared/locales/helpers"
import { formatRub } from "../models/labels"
import { type PaymentOrder } from "../models/payment-order.model"
import { ChargebackStatusBadge, PaymentStatusBadge, RefundStatusBadge } from "./status-badge"

const formatDate = (value: string) => {
  const date = dayjs(value)
  return date.isValid() ? date.format("DD.MM.YYYY HH:mm") : value
}

const StatusHint = ({ status }: { status: string }) => {
  switch (status) {
    case "succeeded":
      return translate["payments.order.succeeded"]()
    case "pending":
      return translate["payments.order.pending"]()
    case "expired":
      return translate["payments.order.expired"]()
    case "refunded":
      return translate["payments.order.refunded"]()
    default:
      return translate["payments.order.failed"]()
  }
}

const InfoRow = ({ label, children }: { label: string, children: ReactNode }) => (
  <div className="flex items-center justify-between gap-3 rounded-lg bg-neutral-800/50 px-3 py-2">
    <span className="text-xs text-neutral-400">{label}</span>
    <span className="text-right text-sm font-semibold text-neutral-50">{children}</span>
  </div>
)

export const PaymentOrderView = ({ order }: { order: PaymentOrder }) => (
  <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
    <header className="flex flex-col gap-1">
      <Typography className="text-2xl font-semibold sm:text-3xl">
        {translate["payments.order.title"]({ id: order.orderId })}
      </Typography>
      <Typography className="text-sm text-neutral-400">
        {StatusHint({ status: order.status })}
      </Typography>
    </header>
    <section className="flex flex-col gap-2 rounded-xl bg-neutral-900 p-3 sm:p-4">
      <InfoRow label={translate["payments.order.status"]()}>
        <PaymentStatusBadge status={order.status} />
      </InfoRow>
      <InfoRow label={translate["payments.order.provider"]()}>
        {order.provider}
      </InfoRow>
      <InfoRow label={translate["payments.order.amount"]()}>
        {formatRub(order.amountMinor)}
      </InfoRow>
      <InfoRow label={translate["payments.order.belkoin"]()}>
        {order.belkoin}
      </InfoRow>
      <InfoRow label={translate["payments.order.expires"]()}>
        {formatDate(order.expiresAt)}
      </InfoRow>
      {order.refundStatus && (
        <InfoRow label={translate["payments.order.refund"]()}>
          <RefundStatusBadge status={order.refundStatus} />
        </InfoRow>
      )}
      {order.chargebackStatus && (
        <InfoRow label={translate["payments.order.chargeback"]()}>
          <ChargebackStatusBadge status={order.chargebackStatus} />
        </InfoRow>
      )}
      {typeof order.refundedBelkoin === "number" && (
        <InfoRow label={translate["payments.order.refunded-belkoin"]()}>
          {order.refundedBelkoin}
        </InfoRow>
      )}
    </section>
    <div className="flex flex-wrap items-center gap-2">
      {order.status === "pending" && order.payUrl && (
        <Link href={order.payUrl} target="_blank" rel="noreferrer">
          <Button background="white" className="h-10 font-semibold">
            {translate["payments.order.pay"]()}
          </Button>
        </Link>
      )}
      <Link href="/store/topup">
        <Button background="default" className="h-10 font-semibold">
          {translate["payments.order.topup"]()}
        </Button>
      </Link>
      <Link href="/store/cart">
        <Button background="default" className="h-10 font-semibold">
          {translate["payments.order.cart"]()}
        </Button>
      </Link>
    </div>
  </div>
)
