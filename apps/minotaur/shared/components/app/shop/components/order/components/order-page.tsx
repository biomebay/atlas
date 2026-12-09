import { useData } from "vike-react/useData"
import type { Data } from "@/pages/store/order/@id/+data"
import { PaymentOrderView } from "@/shared/components/app/payments/components/payment-order"
import { GameOrder } from "./game-order"

export const OrderPage = () => {
  const data = useData<Data>()

  if (data.kind === "payment") return <PaymentOrderView order={data.data} />

  return <GameOrder />
}
