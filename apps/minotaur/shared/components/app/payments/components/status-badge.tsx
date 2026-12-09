import { clsx } from "cnfast"
import {
  chargebackStatusLabel, chargebackStatusTone, paymentStatusLabel,
  paymentStatusTone, refundStatusLabel, type PaymentStatusTone,
} from "../models/labels"

const TONE_STYLES: Record<PaymentStatusTone, string> = {
  success: "border-green-500/20 bg-green-500/10 text-green-400",
  pending: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  danger: "border-red/20 bg-red/10 text-red",
  refund: "border-violet-500/20 bg-violet-500/10 text-violet-300",
  neutral: "border-neutral-700 bg-neutral-800 text-neutral-300",
}

type BadgeProps = {
  status?: string | null
  className?: string
}

export const PaymentStatusBadge = ({ status, className }: BadgeProps) => (
  <span className={clsx(
    "inline-flex items-center rounded-md border px-2 py-0.5 text-xs whitespace-nowrap",
    TONE_STYLES[paymentStatusTone(status)],
    className,
  )}>
    {paymentStatusLabel(status)}
  </span>
)

export const RefundStatusBadge = ({ status, className }: BadgeProps) => (
  <span className={clsx(
    "inline-flex items-center rounded-md border px-2 py-0.5 text-xs whitespace-nowrap",
    TONE_STYLES[paymentStatusTone(status)],
    className,
  )}>
    {refundStatusLabel(status)}
  </span>
)

export const ChargebackStatusBadge = ({ status, className }: BadgeProps) => (
  <span className={clsx(
    "inline-flex items-center rounded-md border px-2 py-0.5 text-xs whitespace-nowrap",
    TONE_STYLES[chargebackStatusTone(status)],
    className,
  )}>
    {chargebackStatusLabel(status)}
  </span>
)
