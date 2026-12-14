import { reatomAsync, withErrorAtom, withStatusesAtom } from "@reatom/framework";
import { atom } from "@reatom/framework";
import { toast } from "sonner";
import { withAssign } from "@reatom/framework";
import { logError } from "@/shared/lib/log";
import { client } from "@/shared/lib/client-wrapper";
import { navigate } from "vike/client/router";
import type { CreateOrderRoutePayload, OrderSingleGamePayload } from "@/shared/schemas/payment";
import { translate } from "@/shared/locales/helpers";
import { cartState, EMPTY_CART_PRICE } from "./store-cart.model";
import { balance } from "../../wallet/models/balance.model";
import { sound } from "@/shared/models/sounds.model";
import { track } from "@/shared/lib/umami";

const getOrderErrorMessage = (message: string) => {
  switch (message.toLowerCase()) {
    case "items-not-found":
      return translate["store.errors.items-not-found"]()
    case "insufficient":
      return translate["store.errors.insufficient"]()
    case "items-already-owned":
      return translate["store.errors.items-already-owned"]()
    case "price-changed":
      return translate["store.errors.price-changed"]()
    case "cart-changed":
      return translate["store.errors.cart-changed"]()
    case "lock_busy":
      return translate["store.errors.busy"]()
    default:
      return translate["store.errors.internal"]()
  }
}

export const order = atom(null, "order").pipe(
  withAssign((_, name) => ({
    create: reatomAsync(async () => {
      // The same key is reused by the client's automatic retry, so a lost
      // response cannot charge the player twice.
      return await client.raw.post<CreateOrderRoutePayload>("/store/order/internal/create", {
        retry: 1,
        json: { idempotencyKey: crypto.randomUUID() }
      })
    }, {
      name: `${name}.create`,
      onFulfill: (ctx, res) => {
        if (res.skipped && res.skipped.length > 0) {
          toast.info(translate["store.orders.skipped"]({ count: res.skipped.length }))
        }

        const price = ctx.get(cartState.price)
        const items = ctx.get(cartState.data).length

        track("store:order_paid", {
          items,
          belkoin: price.BELKOIN,
          charism: price.CHARISM,
          server: price.server || null,
        })

        sound.play(ctx, res.skipped?.length ? "info" : "success")

        cartState.data(ctx, []);
        cartState.price(ctx, EMPTY_CART_PRICE);
        balance.refetchAll(ctx);

        ctx.schedule(() => navigate(getOrderUrl(res.purchase.uniqueId)))
      },
      onReject: (ctx, e) => {
        logError(e);

        if (e instanceof Error) {
          sound.play(ctx, "error")
          toast.error(getOrderErrorMessage(e.message))
        }
      }
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
    )
  }))
)

export async function getOrder(id: string, init: RequestInit): Promise<OrderSingleGamePayload> {
  const data = await client.get("/store/order/internal/{id}", {
    params: { path: { id } },
    headers: init.headers,
    signal: init.signal,
  })

  return {
    unique_id: data.unique_id,
    initiator: data.initiator,
    created_at: new Date(data.created_at),
    finished_at: data.finished_at ? new Date(data.finished_at) : null,
    status: data.status,
    price: (data.price ?? {}) as Record<string, number>,
    items: data.items.map((item) => ({
      id: item.id,
      store_item_id: item.store_item_id,
      name: item.name,
      recipient: item.recipient,
      ...(item.delivery_status ? { delivery_status: item.delivery_status } : {}),
      revoked_at: item.revoked_at ? new Date(item.revoked_at) : null,
    })),
  }
}

export const getOrderUrl = (uniqueId: string) => `/store/order/${uniqueId}`;
export const loaderIsActiveAtom = atom((ctx) => ctx.spy(order.create.statusesAtom).isPending)
