import { type PageContextServer } from "vike/types";
import { useConfig } from 'vike-react/useConfig'
import { logRouting } from "@/shared/lib/log";
import { getOrder } from "@/shared/components/app/shop/models/store-order.model";
import {
  getPaymentOrder, type PaymentOrder,
} from "@/shared/components/app/payments/models/payment-order.model";
import { render } from "vike/abort";
import { getNotExistUrlByEntity } from "@/shared/lib/helpers";
import { translate } from "@/shared/locales/helpers"
import type { OrderSingleGamePayload } from "@/shared/schemas/payment"

export type StoreOrderPageData =
  | { kind: "game", data: OrderSingleGamePayload }
  | { kind: "payment", data: PaymentOrder }

export type Data = StoreOrderPageData;

function gameMetadata(order: OrderSingleGamePayload) {
  return {
    title: translate["store.order.page-title"]({ id: order.unique_id })
  }
}

function paymentMetadata(order: PaymentOrder) {
  return {
    title: translate["payments.order.page-title"]({ id: order.orderId })
  }
}

export const data = async (pageCtx: PageContextServer) => {
  logRouting(pageCtx.urlPathname, data.name)

  const config = useConfig()
  const headers = pageCtx.headers ?? undefined
  const orderId = pageCtx.routeParams.id

  const gameOrder = await getOrder(orderId, { headers }).catch(() => null)
  if (gameOrder) {
    config(gameMetadata(gameOrder))
    return { kind: "game", data: gameOrder } satisfies StoreOrderPageData
  }

  const paymentOrder = await getPaymentOrder(orderId, { headers }).catch(() => null)
  if (paymentOrder) {
    config(paymentMetadata(paymentOrder))
    return { kind: "payment", data: paymentOrder } satisfies StoreOrderPageData
  }

  throw render(getNotExistUrlByEntity())
}
