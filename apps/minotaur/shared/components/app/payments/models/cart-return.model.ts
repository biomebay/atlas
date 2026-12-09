import { atom } from "@reatom/framework"
import { pageState } from "@/shared/models/page-context.model"

export type CartPaymentResult = "success" | "pending" | "failed" | "refunded"

const STATUS_ALIASES: Record<string, CartPaymentResult> = {
  success: "success",
  succeeded: "success",
  paid: "success",
  pending: "pending",
  processing: "pending",
  failed: "failed",
  error: "failed",
  canceled: "failed",
  cancelled: "failed",
  refunded: "refunded",
}

export type CartPaymentReturn = {
  status: CartPaymentResult
  orderId: string | null
}

export const cartPaymentReturnAtom = atom((ctx): CartPaymentReturn | null => {
  const search = ctx.spy(pageState.urlParsed)?.search
  if (!search) return null

  const rawStatus = typeof search.payment === "string"
    ? search.payment.trim().toLowerCase()
    : ""
  const status = STATUS_ALIASES[rawStatus]
  if (!status) return null

  const orderId = typeof search.orderId === "string" && search.orderId.trim().length > 0
    ? search.orderId.trim()
    : null

  return { status, orderId }
}, "cartPaymentReturn")
