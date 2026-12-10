import {
  action, atom, reatomAsync,
  withAbort, withCache, withErrorAtom, withStatusesAtom,
  type AsyncCtx, type Ctx,
} from "@reatom/framework"
import { alertDialog } from "@/shared/components/config/alert-dialog/alert-dialog.model"

export type CrudResourceConfig<T, CreateBody = never, UpdateBody = never> = {
  name: string
  fetchList: (ctx: AsyncCtx) => Promise<T[]>
  key: (item: T) => string | number
  create?: {
    request: (ctx: AsyncCtx, body: CreateBody) => Promise<T>
    onSuccess?: (ctx: Ctx, item: T) => void
  }
  update?: {
    request: (ctx: AsyncCtx, id: string | number, body: UpdateBody) => Promise<T>
    onSuccess?: (ctx: Ctx, item: T) => void
  }
  remove?: {
    request: (ctx: AsyncCtx, item: T) => Promise<unknown>
    /** Used when no custom `confirm` is set. */
    confirmTitle?: (item: T) => string
    /** Overrides the default dialog. */
    confirm?: (ctx: Ctx, item: T) => void
    onSuccess?: (ctx: Ctx, item: T) => void
  }
  onReject?: (ctx: Ctx, error: unknown) => void
  /** Empty lists are `null` at the model boundary by default. */
  emptyAsNull?: boolean
}

export function createCrudResource<T, CreateBody = never, UpdateBody = never>(
  config: CrudResourceConfig<T, CreateBody, UpdateBody>,
) {
  const { name } = config
  const dataAtom = atom<T[] | null>(null, `${name}.data`)
  const itemsAtom = atom((ctx) => ctx.spy(dataAtom) ?? [], `${name}.items`)

  const fetch = reatomAsync(async (ctx) => {
    return await ctx.schedule(() => config.fetchList(ctx))
  }, {
    name: `${name}.fetch`,
    onFulfill: (ctx, items) => {
      dataAtom(ctx, items.length === 0 && (config.emptyAsNull ?? true) ? null : items)
    },
    onReject: config.onReject,
  }).pipe(
    withStatusesAtom(),
    withErrorAtom(),
    withCache({ swr: false }),
    withAbort(),
  )

  const createConfig = config.create
  const create = createConfig
    ? reatomAsync(async (ctx, body: CreateBody) => {
      return await createConfig.request(ctx, body)
    }, {
      name: `${name}.create`,
      onFulfill: (ctx, item) => {
        dataAtom(ctx, (current) => [...(current ?? []), item])
        fetch.cacheAtom.reset(ctx)
        createConfig.onSuccess?.(ctx, item)
      },
      onReject: config.onReject,
    }).pipe(withStatusesAtom(), withErrorAtom())
    : undefined

  const updateConfig = config.update
  const update = updateConfig
    ? reatomAsync(async (ctx, id: string | number, body: UpdateBody) => {
      return await updateConfig.request(ctx, id, body)
    }, {
      name: `${name}.update`,
      onFulfill: (ctx, item) => {
        dataAtom(ctx, (current) => current
          ? current.map((row) => config.key(row) === config.key(item) ? item : row)
          : current)
        fetch.cacheAtom.reset(ctx)
        updateConfig.onSuccess?.(ctx, item)
      },
      onReject: config.onReject,
    }).pipe(withStatusesAtom(), withErrorAtom())
    : undefined

  const removeConfig = config.remove
  const remove = removeConfig
    ? reatomAsync(async (ctx, item: T) => {
      await removeConfig.request(ctx, item)
      return item
    }, {
      name: `${name}.remove`,
      onFulfill: (ctx, item) => {
        dataAtom(ctx, (current) => current
          ? current.filter((row) => config.key(row) !== config.key(item))
          : current)
        fetch.cacheAtom.reset(ctx)
        removeConfig.onSuccess?.(ctx, item)
      },
      onReject: config.onReject,
    }).pipe(withStatusesAtom(), withErrorAtom())
    : undefined

  const confirmDelete = removeConfig && remove
    ? action((ctx, item: T) => {
      if (removeConfig.confirm) {
        removeConfig.confirm(ctx, item)
        return
      }

      alertDialog.open(ctx, {
        title: removeConfig.confirmTitle?.(item) ?? "",
        onConfirm: () => remove(ctx, item),
        errorAtom: remove.errorAtom,
      })
    }, `${name}.confirmDelete`)
    : undefined

  return {
    dataAtom,
    itemsAtom,
    fetch,
    create,
    update,
    remove,
    confirmDelete,
  }
}
