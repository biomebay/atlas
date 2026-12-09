import { getLocale } from "@/paraglide/runtime"
import { translate } from "@/shared/locales/helpers"

const numberLocale = () => (getLocale() === "en" ? "en-US" : "ru-RU")

export function formatNumber(value: number, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(numberLocale(), options).format(value)
}

export function formatRub(amountMinor: number) {
  const value = amountMinor / 100
  const fractionDigits = Number.isInteger(value) ? 0 : 2

  return `${formatNumber(value, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: 2,
  })} ₽`
}

export function formatBelkoin(value: number) {
  return formatNumber(value, { maximumFractionDigits: 2 })
}

export type PaymentStatusTone = "success" | "pending" | "danger" | "neutral" | "refund"

const STATUS_LABELS: Record<string, () => string> = {
  pending: () => translate["payments.status.pending"](),
  processing: () => translate["payments.status.processing"](),
  succeeded: () => translate["payments.status.succeeded"](),
  failed: () => translate["payments.status.failed"](),
  expired: () => translate["payments.status.expired"](),
  refunded: () => translate["payments.status.refunded"](),
  canceled: () => translate["payments.status.canceled"](),
  none: () => translate["payments.status.none"](),
  won: () => translate["payments.status.won"](),
  lost: () => translate["payments.status.lost"](),
}

const REFUND_LABELS: Record<string, () => string> = {
  none: () => translate["payments.status.none"](),
  pending: () => translate["payments.status.processing"](),
  processing: () => translate["payments.status.processing"](),
  succeeded: () => translate["payments.status.refunded"](),
  failed: () => translate["payments.status.failed"](),
}

export const paymentStatusLabel = (status?: string | null) => {
  if (!status) return translate["payments.status.unknown"]()

  return STATUS_LABELS[status]?.() ?? translate["payments.status.unknown"]()
}

export const refundStatusLabel = (status?: string | null) => {
  if (!status) return translate["payments.status.none"]()

  return REFUND_LABELS[status]?.() ?? translate["payments.status.unknown"]()
}

export const chargebackStatusLabel = (status?: string | null) => {
  if (!status) return translate["payments.status.none"]()

  return STATUS_LABELS[status]?.() ?? translate["payments.status.unknown"]()
}

export const paymentStatusTone = (status?: string | null): PaymentStatusTone => {
  switch (status) {
    case "succeeded":
      return "success"
    case "pending":
    case "processing":
      return "pending"
    case "failed":
    case "expired":
    case "canceled":
      return "danger"
    case "refunded":
      return "refund"
    default:
      return "neutral"
  }
}

export const chargebackStatusTone = (status?: string | null): PaymentStatusTone => {
  switch (status) {
    case "won":
      return "success"
    case "pending":
      return "pending"
    case "lost":
      return "danger"
    default:
      return "neutral"
  }
}
