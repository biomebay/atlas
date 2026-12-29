import {
  getStoreItemComplianceError,
  getStoreItemComplianceMessage,
  storeItemBaseSchema,
  storeItemCreateSchema,
} from '@/shared/schemas/store';
import { logError } from "@/shared/lib/log";
import { action, atom, type AtomState, withErrorAtom } from "@reatom/framework";
import {
  reatomAsync, sleep,
  withAssign, withConcurrency, withDataAtom, withReset, withStatusesAtom
} from "@reatom/framework";
import { onConnect } from "@reatom/framework";
import { updateFromSource } from "@reatom/url";
import { type StoreItemsPayload } from "../../../shop/models/store.model";
import { client } from "@/shared/lib/client-wrapper";
import { toast } from "sonner";
import { notifyAboutRestrictRole } from "../../shared/models/actions.model";
import { alertDialog } from "@/shared/components/config/alert-dialog/alert-dialog.model";
import * as z from "zod";
import type { JSONContent } from "@tiptap/react";
import { translate } from "@/shared/locales/helpers"
import { type StoreItem } from '../../../shop/models/store-item.model';
import { isError } from '@/shared/lib/utils';

type CreateItemStoreSchema = z.infer<typeof storeItemCreateSchema>

export type AdminStoreItem = StoreItem & {
  gameplay_impact: "none" | "cosmetic" | "advantage"
  sellable_for_fiat: boolean
}

export type AdminStoreItemsParams = {
  category: "all" | "donate" | "event" | "cosmetic" | "kit"
  wallet: "ALL" | "CHARISM" | "BELKOIN"
  searchQuery?: string
  endCursor?: string
}

type AdminStoreItemsPayload = Omit<NonNullable<StoreItemsPayload>, "data"> & {
  data: AdminStoreItem[]
}

/** Admin page size; the API returns hidden/legacy items and compliance fields too. */
async function getAdminStoreItems(params: AdminStoreItemsParams): Promise<AdminStoreItemsPayload> {
  return client.raw.get<AdminStoreItemsPayload>("/privated/store/item/list", {
    params: { query: params },
  })
}

type StoreItemsPage = AdminStoreItemsPayload

export const createStoreItemState = atom(null, "createStoreItemState").pipe(
  withAssign((_, name) => ({
    title: atom<CreateItemStoreSchema["title"]>("", `${name}.title`).pipe(withReset()),
    description: atom<Nullable<CreateItemStoreSchema["description"]>>(null, `${name}.description`).pipe(withReset()),
    imgUrl: atom<Nullable<CreateItemStoreSchema["imageUrl"]>>(null, `${name}.imgUrl`).pipe(withReset()),
    imageUploading: atom(false, `${name}.imageUploading`),
    imageError: atom<Nullable<string>>(null, `${name}.imageError`),
    currency: atom<CreateItemStoreSchema["currency"]>("BELKOIN", `${name}.currency`).pipe(withReset()),
    value: atom<Nullable<CreateItemStoreSchema["value"]>>(null, `${name}.value`).pipe(withReset()),
    content: atom<JSONContent>({}, `${name}.content`).pipe(withReset()),
    price: atom<CreateItemStoreSchema["price"]>("0", `${name}.price`).pipe(withReset()),
    command: atom<CreateItemStoreSchema["command"]>("", `${name}.command`).pipe(withReset()),
    refundCmd: atom<Nullable<CreateItemStoreSchema["refund_cmd"]>>(null, `${name}.refundCmd`).pipe(withReset()),
    type: atom<CreateItemStoreSchema["type"]>("donate", `${name}.type`).pipe(withReset()),
    gameplayImpact: atom<CreateItemStoreSchema["gameplay_impact"]>("none", `${name}.gameplayImpact`).pipe(withReset()),
    sellableForFiat: atom<CreateItemStoreSchema["sellable_for_fiat"]>(false, `${name}.sellableForFiat`).pipe(withReset()),
  }))
)
export const createStoreItemBodyAtom = atom((ctx) => ({
  title: ctx.spy(createStoreItemState.title),
  description: ctx.spy(createStoreItemState.description),
  imageUrl: ctx.spy(createStoreItemState.imgUrl),
  value: ctx.spy(createStoreItemState.value) ?? "",
  currency: ctx.spy(createStoreItemState.currency),
  content: ctx.spy(createStoreItemState.content),
  price: ctx.spy(createStoreItemState.price),
  command: ctx.spy(createStoreItemState.command),
  refund_cmd: ctx.spy(createStoreItemState.refundCmd),
  type: ctx.spy(createStoreItemState.type),
  gameplay_impact: ctx.spy(createStoreItemState.gameplayImpact),
  sellable_for_fiat: ctx.spy(createStoreItemState.sellableForFiat),
}), "createStoreItemBody")

/** Field-level errors; the API validates again. */
export const createStoreItemValidationAtom = atom((ctx) => {
  const result = storeItemCreateSchema.safeParse(ctx.spy(createStoreItemBodyAtom))
  const errors: Record<string, string> = {}

  if (!result.success) {
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? "")
      if (key && !errors[key]) errors[key] = issue.message
    }
  }

  return { valid: result.success, errors }
}, "createStoreItemValidation")

export const createStoreItem = atom(null, "createStoreItem").pipe(
  withAssign((_, name) => ({
    resetFull: action((ctx) => {
      createStoreItemState.title.reset(ctx)
      createStoreItemState.description.reset(ctx)
      createStoreItemState.imgUrl.reset(ctx)
      createStoreItemState.imageUploading(ctx, false)
      createStoreItemState.imageError(ctx, null)
      createStoreItemState.currency.reset(ctx)
      createStoreItemState.value.reset(ctx)
      createStoreItemState.content.reset(ctx)
      createStoreItemState.price.reset(ctx)
      createStoreItemState.command.reset(ctx)
      createStoreItemState.refundCmd.reset(ctx)
      createStoreItemState.type.reset(ctx)
      createStoreItemState.gameplayImpact.reset(ctx)
      createStoreItemState.sellableForFiat.reset(ctx)
    }),
    uploadImage: reatomAsync(async (_ctx, file: File) => {
      const form = new FormData()
      form.append("file", file)

      return await client.post("/privated/store/item/image", {
        body: form
      })
    }, {
      name: `${name}.uploadImage`,
      onFulfill: (ctx, result) => {
        createStoreItemState.imgUrl(ctx, result.key)
        createStoreItemState.imageError(ctx, null)
      },
      onReject: (ctx, err) => {
        createStoreItemState.imageError(ctx, isError(err) ? err.message : translate["panel.could-not-load-the-image"]())
        logError(err, { type: "combined" })
      }
    }).pipe(
      withStatusesAtom()
    ),
    submit: reatomAsync(async (ctx) => {
      return await client.raw.post<StoreItem>("/privated/store/item/create", {
        json: ctx.get(createStoreItemBodyAtom)
      })
    }, {
      name: `${name}.submit`,
      onFulfill: (ctx) => {
        toast.success(translate["panel.item-created"]());
        storeItems.fetch(ctx)
        createStoreItem.resetFull(ctx)
        storeState.close(ctx)
      },
      onReject: (_, e) => {
        notifyAboutRestrictRole(e)
        logError(e, { type: "combined" })
      }
    }).pipe(
      withStatusesAtom()
    )
  }))
)

export const duplicateStoreItem = reatomAsync(async (_, id: number) => {
  return await client.raw.get<AdminStoreItem>("/privated/store/item/{id}", {
    params: { path: { id } }
  })
}, {
  name: "duplicateStoreItem",
  onFulfill: (ctx, item) => {
    if (!item) return

    createStoreItemState.title(ctx, translate["panel.copy-suffix"]({ title: item.title }))
    createStoreItemState.description(ctx, item.description ?? null)
    createStoreItemState.imgUrl(ctx, item.imageUrl ?? null)
    createStoreItemState.currency(ctx, item.currency as AtomState<typeof createStoreItemState.currency>)
    createStoreItemState.value(ctx, item.value)
    createStoreItemState.content(ctx, (item.content ?? {}) as JSONContent)
    createStoreItemState.price(ctx, String(item.price))
    createStoreItemState.command(ctx, item.command ?? "")
    createStoreItemState.refundCmd(ctx, item.refund_cmd ?? null)
    createStoreItemState.type(ctx, item.type as AtomState<typeof createStoreItemState.type>)
    createStoreItemState.gameplayImpact(ctx, item.gameplay_impact)
    // A duplicate must never go live automatically.
    createStoreItemState.sellableForFiat(ctx, false)
    storeState.openCreate(ctx)
  },
  onReject: (_, e) => {
    logError(e, { type: "combined" })
    toast.error(translate["panel.could-not-open-the-item"]())
  }
}).pipe(
  withStatusesAtom()
)

export const deleteStoreItem = atom(null, "deleteStoreItem").pipe(
  withAssign((_, name) => ({
    before: action((ctx, item: StoreItem) => {
      alertDialog.open(ctx, {
        title: translate["panel.confirm-delete"]({ title: item.title }),
        onConfirm: () => deleteStoreItem.submit(ctx, item.id),
        errorAtom: deleteStoreItem.submit.errorAtom,
      });
    }),
    submit: reatomAsync(async (_, id: number) => {
      return await client
        .delete("/privated/store/item/{id}", { params: { path: { id } } })
    }, {
      name: `${name}.submit`,
      onFulfill: (ctx, _) => {
        toast.success(translate["panel.item-deleted"]());
        storeItems.fetch(ctx)
      },
      onReject: (_, e) => logError(e, { type: "combined" })
    }).pipe(
      withStatusesAtom(),
      withErrorAtom()
    )
  }))
)

export const itemToEditAtom = atom<AdminStoreItem | null>(null).pipe(withReset())
export const editStoreItemAttemptedAtom = atom(false, "editStoreItemAttempted")

export const editStoreItemState = atom(null, "editStoreItemState").pipe(
  withAssign((_, name) => ({
    title: atom<string>("", `${name}.title`),
    description: atom<string | null>(null, `${name}.description`),
    imageUrl: atom<string>("", `${name}.imageUrl`),
    imageUploading: atom(false, `${name}.imageUploading`),
    imageError: atom<string | null>(null, `${name}.imageError`),
    currency: atom<string>("BELKOIN", `${name}.currency`),
    value: atom<string>("", `${name}.value`),
    content: atom<JSONContent>({}, `${name}.content`),
    price: atom<string>("0", `${name}.price`),
    command: atom<string>("", `${name}.command`),
    refundCmd: atom<string | null>(null, `${name}.refundCmd`),
    type: atom<string>("event", `${name}.type`),
    gameplayImpact: atom<"none" | "cosmetic" | "advantage">("none", `${name}.gameplayImpact`),
    sellableForFiat: atom(false, `${name}.sellableForFiat`),
  }))
)

export const editStoreItemBodyAtom = atom((ctx) => ({
  title: ctx.spy(editStoreItemState.title),
  description: ctx.spy(editStoreItemState.description),
  imageUrl: ctx.spy(editStoreItemState.imageUrl) || null,
  value: ctx.spy(editStoreItemState.value),
  currency: ctx.spy(editStoreItemState.currency),
  content: ctx.spy(editStoreItemState.content),
  price: ctx.spy(editStoreItemState.price),
  command: ctx.spy(editStoreItemState.command),
  refund_cmd: ctx.spy(editStoreItemState.refundCmd),
  type: ctx.spy(editStoreItemState.type),
  gameplay_impact: ctx.spy(editStoreItemState.gameplayImpact),
  sellable_for_fiat: ctx.spy(editStoreItemState.sellableForFiat),
}), "editStoreItemBody")

/** Same rules as create; the API validates again. */
export const editStoreItemValidationAtom = atom((ctx) => {
  const previous = ctx.spy(itemToEditAtom)
  const result = storeItemBaseSchema.safeParse(ctx.spy(editStoreItemBodyAtom))
  const errors: Record<string, string> = {}
  let valid = result.success

  if (!result.success) {
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? "")
      if (key && !errors[key]) errors[key] = issue.message
    }
  } else {
    const complianceError = getStoreItemComplianceError(
      result.data,
      previous ? { type: previous.type, gameplay_impact: previous.gameplay_impact } : undefined,
    )

    if (complianceError) {
      valid = false
      errors[complianceError === "kit" ? "gameplay_impact" : "sellable_for_fiat"] =
        getStoreItemComplianceMessage(complianceError)
    }
  }

  return { valid, errors }
}, "editStoreItemValidation")

export const editStoreItem = atom(null, "editStoreItem").pipe(
  withAssign((_, name) => ({
    load: action((ctx, item: AdminStoreItem) => {
      editStoreItemState.title(ctx, item.title)
      editStoreItemState.description(ctx, item.description ?? null)
      editStoreItemState.imageUrl(ctx, item.imageUrl)
      editStoreItemState.imageUploading(ctx, false)
      editStoreItemState.imageError(ctx, null)
      editStoreItemState.currency(ctx, item.currency)
      editStoreItemState.value(ctx, item.value)
      editStoreItemState.content(ctx, (item.content ?? {}) as JSONContent)
      editStoreItemState.price(ctx, String(item.price))
      editStoreItemState.command(ctx, item.command ?? "")
      editStoreItemState.refundCmd(ctx, item.refund_cmd ?? null)
      editStoreItemState.type(ctx, item.type)
      editStoreItemState.gameplayImpact(ctx, item.gameplay_impact)
      editStoreItemState.sellableForFiat(ctx, item.sellable_for_fiat)
      editStoreItemAttemptedAtom(ctx, false)
    }),
    uploadImage: reatomAsync(async (_, file: File) => {
      const form = new FormData()
      form.append("file", file)

      return await client.post("/privated/store/item/image", {
        body: form
      })
    }, {
      name: `${name}.uploadImage`,
      onFulfill: (ctx, result) => {
        editStoreItemState.imageUrl(ctx, result.key)
        editStoreItemState.imageError(ctx, null)
      },
      onReject: (ctx, err) => {
        editStoreItemState.imageError(ctx, isError(err) ? err.message : translate["panel.could-not-load-the-image"]())
        logError(err, { type: "combined" })
      }
    }).pipe(
      withStatusesAtom()
    ),
    submit: reatomAsync(async (ctx, id: number) => {
      const body = [
        { field: "title", value: ctx.get(editStoreItemState.title) },
        { field: "description", value: ctx.get(editStoreItemState.description) },
        { field: "imageUrl", value: ctx.get(editStoreItemState.imageUrl) },
        { field: "type", value: ctx.get(editStoreItemState.type) },
        { field: "command", value: ctx.get(editStoreItemState.command) },
        { field: "refund_cmd", value: ctx.get(editStoreItemState.refundCmd) },
        { field: "value", value: ctx.get(editStoreItemState.value) },
        { field: "currency", value: ctx.get(editStoreItemState.currency) },
        { field: "price", value: Number(ctx.get(editStoreItemState.price)) },
        { field: "gameplay_impact", value: ctx.get(editStoreItemState.gameplayImpact) },
        { field: "sellable_for_fiat", value: ctx.get(editStoreItemState.sellableForFiat) },
        { field: "content", value: ctx.get(editStoreItemState.content) },
      ]

      return await client.raw
        .post(`/privated/store/item/${id}/edit`, { json: body })
    }, {
      name: `${name}.submit`,
      onFulfill: (ctx) => {
        toast.success(translate["panel.item-updated"]());
        storeItems.fetch(ctx);
        storeState.close(ctx);
      },
      onReject: (_, e) => logError(e, { type: "combined" })
    }).pipe(
      withStatusesAtom()
    )
  }))
)

const storeHref = (target: "create" | "edit" | "view", id?: number | null) => {
  const params = new URLSearchParams()
  if (target !== "view") params.set("target", target)
  if (target === "edit" && id) params.set("id", String(id))
  const search = params.toString()
  return `/private/store${search ? `?${search}` : ""}`
}

const syncStoreUrl = (
  ctx: Parameters<typeof storeState.searchParamTarget>[0],
  target: "create" | "edit" | "view",
  id?: number | null,
  replace = false,
) => {
  if (typeof window === "undefined") return

  const href = new URL(storeHref(target, id), window.location.origin)
  if (replace) window.history.replaceState(null, "", href)
  else window.history.pushState(null, "", href)
  // Sync the URL atom without a second history write.
  updateFromSource(ctx, href)
}

export const storeState = atom(null, "storeState").pipe(
  withAssign((_, name) => ({
    searchParamTarget: atom<"create" | "edit" | "view">("view", `${name}.searchParamTarget`),
    editId: atom<number | null>(null, `${name}.editId`),
    category: atom<AdminStoreItemsParams["category"]>("all", `${name}.category`),
    wallet: atom<AdminStoreItemsParams["wallet"]>("ALL", `${name}.wallet`),
    searchQuery: atom("", `${name}.searchQuery`),
    openCreate: action((ctx) => {
      storeState.searchParamTarget(ctx, "create")
      storeState.editId(ctx, null)
      syncStoreUrl(ctx, "create")
    }, `${name}.openCreate`),
    openEdit: action((ctx, id: number) => {
      storeState.searchParamTarget(ctx, "edit")
      storeState.editId(ctx, id)
      syncStoreUrl(ctx, "edit", id)
    }, `${name}.openEdit`),
    close: action((ctx) => {
      storeState.searchParamTarget(ctx, "view")
      storeState.editId(ctx, null)
      syncStoreUrl(ctx, "view", null, true)
    }, `${name}.close`),
    syncFromUrl: action((ctx) => {
      if (typeof window === "undefined") return

      const params = new URLSearchParams(window.location.search)
      const target = params.get("target")
      const id = Number(params.get("id"))

      if (target === "create") {
        storeState.searchParamTarget(ctx, "create")
        storeState.editId(ctx, null)
        return
      }

      if (target === "edit" && Number.isInteger(id) && id > 0) {
        storeState.searchParamTarget(ctx, "edit")
        storeState.editId(ctx, id)
        return
      }

      storeState.searchParamTarget(ctx, "view")
      storeState.editId(ctx, null)
    }, `${name}.syncFromUrl`),
  }))
)

onConnect(storeState.searchParamTarget, (ctx) => {
  if (typeof window === "undefined") return

  const sync = () => storeState.syncFromUrl(ctx)
  sync()
  window.addEventListener("popstate", sync)
  return () => window.removeEventListener("popstate", sync)
})

storeState.editId.onChange(async (ctx, id) => {
  if (id === null) return

  const item = await client.raw
    .get<AdminStoreItem>("/privated/store/item/{id}", { params: { path: { id } } })
    .catch(() => null)

  if (!item) {
    toast.error(translate["panel.item-not-found"]())
    storeState.close(ctx)
    return
  }

  itemToEditAtom(ctx, item)
})

export const storeItems = atom(null, "storeItems").pipe(
  withAssign((_, name) => ({
    fetch: reatomAsync(async (ctx) => {
      const params: AdminStoreItemsParams = {
        category: ctx.get(storeState.category),
        wallet: ctx.get(storeState.wallet),
        searchQuery: ctx.get(storeState.searchQuery).trim() || undefined
      }

      return await ctx.schedule(() => getAdminStoreItems(params))
    }, {
      name: `${name}.fetch`,
      onReject: (_, e) => logError(e, { type: "combined" })
    }).pipe(
      withDataAtom(null),
      withStatusesAtom(),
      withErrorAtom()
    ),
    loadMore: reatomAsync(async (ctx): Promise<StoreItemsPage | null> => {
      const current: StoreItemsPage | null = ctx.get(storeItems.fetch.dataAtom)
      if (!current?.meta?.hasNextPage || !current.meta.endCursor) return null

      return await ctx.schedule(() => getAdminStoreItems({
        category: ctx.get(storeState.category),
        wallet: ctx.get(storeState.wallet),
        searchQuery: ctx.get(storeState.searchQuery).trim() || undefined,
        endCursor: current.meta.endCursor
      }))
    }, {
      name: `${name}.loadMore`,
      onFulfill: (ctx, page: StoreItemsPage | null) => {
        if (!page) return

        const current: StoreItemsPage | null = ctx.get(storeItems.fetch.dataAtom)
        if (!current) return

        const seen = new Set(current.data.map((item) => item.id))
        storeItems.fetch.dataAtom(ctx, {
          data: [...current.data, ...page.data.filter((item) => !seen.has(item.id))],
          meta: page.meta
        })
      },
      onReject: (_, e) => logError(e, { type: "combined" })
    }).pipe(
      withStatusesAtom()
    ),
    search: action(async (ctx, value: string) => {
      storeState.searchQuery(ctx, value)
      await sleep(250)
      storeItems.fetch(ctx)
    }).pipe(withConcurrency()),
    setCategory: action((ctx, value: AdminStoreItemsParams["category"]) => {
      storeState.category(ctx, value)
      storeItems.fetch(ctx)
    }),
    setWallet: action((ctx, value: AdminStoreItemsParams["wallet"]) => {
      storeState.wallet(ctx, value)
      storeItems.fetch(ctx)
    }),
    resetFilters: action((ctx) => {
      storeState.category(ctx, "all")
      storeState.wallet(ctx, "ALL")
      storeState.searchQuery(ctx, "")
      storeItems.fetch(ctx)
    })
  }))
)
