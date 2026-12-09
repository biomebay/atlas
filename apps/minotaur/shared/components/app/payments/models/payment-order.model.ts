import { client } from "@/shared/lib/client-wrapper"

export type PaymentOrder = ExtractApiData<"getPaymentsOrdersByOrderId">["data"]

export async function getPaymentOrder(
  orderId: string,
  init?: Pick<RequestInit, "headers" | "signal">,
) {
  return client.get("/payments/orders/{orderId}", {
    ...init,
    params: { path: { orderId } },
  })
}
