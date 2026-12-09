import { Link } from "@/shared/components/config/link/link";
import { Typography } from "@/shared/ui/typography"
import { dayjs } from "@/shared/lib/dayjs";
import { useData } from "vike-react/useData";
import type { Data } from "@/pages/store/order/@id/+data";
import type { OrderSingleGamePayload } from "@/shared/schemas/payment";
import { createLink } from "@/shared/components/config/link/link.model";
import { translate } from "@/shared/locales/helpers";

const OrderStatus = ({ status, finishedAt }: { status: string, finishedAt?: Date | null }) => {
  if (status === "refunded") {
    return <span className="text-red">{translate["store.orders.status.refunded"]()}</span>
  }

  if (finishedAt) {
    return (
      <span className="text-green-600" title={dayjs(finishedAt).format("DD MMM YYYY, HH:mm")}>
        {translate["store.order.completed"]()}
      </span>
    )
  }

  return <span className="text-neutral-400">{translate["store.order.in-progress"]()}</span>
}

export const GameOrder = () => {
  const data = useData<Data>().data as OrderSingleGamePayload
  if (!data) return null;

  return (
    <div className="flex flex-col gap-6 mx-auto rounded-2xl">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl md:text-3xl font-bold">
          {translate["store.orders.order"]({ id: data.unique_id })}
        </h1>
        <Typography className="text-neutral-50 text-lg">
          {translate["store.order.initiator"]()}:&nbsp;
          <span className="text-neutral-400">
            {data.initiator}
          </span>
        </Typography>
        <Typography className="text-neutral-50 text-lg">
          {translate["store.order.created"]()}:&nbsp;
          <span className="text-neutral-400">
            {dayjs(data.created_at).format("DD MMM YYYY, HH:mm")}
          </span>
        </Typography>
        <Typography className="text-neutral-50 text-lg">
          {translate["store.order.status"]()}: <OrderStatus status={data.status} finishedAt={data.finished_at} />
        </Typography>
      </header>
      <section className="flex flex-col h-full gap-2 w-full">
        <h2 className="font-semibold text-xl">
          {translate["store.order.items"]()}
        </h2>
        <div className="flex flex-col gap-1 w-full">
          {data.items.map((item) => (
            <Link
              key={item.id}
              href={createLink("store", item.store_item_id.toString())}
              target="_blank"
              className="flex hover:bg-neutral-800 flex-col md:flex-row justify-between md:items-center border border-neutral-800 p-4 rounded-lg"
            >
              <div className="mb-2 md:mb-0">
                <Typography className="text-neutral-200 font-medium">
                  {item.name}
                </Typography>
                <Typography className="text-neutral-400 text-sm">
                  ID: {item.store_item_id}
                </Typography>
              </div>
              <div className="flex flex-col items-start gap-1 text-neutral-300 text-sm md:items-end md:text-base">
                <span>{translate["store.order.recipient"]()}: {item.recipient}</span>
                {item.delivery_status === "revoked" && (
                  <span className="text-xs text-red">{translate["store.order.delivery.revoked"]()}</span>
                )}
                {item.delivery_status === "pending" && (
                  <span className="text-xs text-amber-400">{translate["store.order.delivery.pending"]()}</span>
                )}
                {item.delivery_status === "failed" && (
                  <span className="text-xs text-red">{translate["store.order.delivery.failed"]()}</span>
                )}
                {item.delivery_status === "skipped" && (
                  <span className="text-xs text-neutral-400">
                    {translate["store.orders.status.skipped"]()}
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
