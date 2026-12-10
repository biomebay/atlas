import { client } from "@/shared/lib/client-wrapper";
import { action, atom, reatomAsync, reatomMap, withAssign, withCache, withDataAtom, withErrorAtom, withStatusesAtom } from "@reatom/framework";
import { notifyAboutRestrictRole } from "./actions.model";
import { invariant, isEmptyArray } from "@/shared/lib/utils";

export type PrivatedMethodsPayload = ExtractApiData<"getPrivatedStoreMethodsList">["data"]

type StoreMethod = PrivatedMethodsPayload[number]
type StoreMethodExtended = StoreMethod & {
  meta: {
    isLoading: boolean
  }
}

const methodsAtom = reatomMap<number, StoreMethodExtended>();

const getMethodIsLoading = (id: number) => atom((ctx) =>
  ctx.spy(methodsAtom).get(id)?.meta.isLoading ?? false
)

const methods = atom(null, "methods").pipe(
  withAssign((_, name) => ({
    fetch: reatomAsync(async (ctx) => {
      return await ctx.schedule(() => client
        .get("/privated/store/methods/list", { signal: ctx.controller.signal })
      )
    }, {
      name: `${name}.fetch`,
      onFulfill: (ctx, res) => {
        const defaultOpts = {
          isLoading: false
        }

        methodsAtom(ctx, new Map(res.map((item) => [item.id, { ...item, meta: defaultOpts }])))
      }
    }).pipe(
      withDataAtom(null, (_, data) => isEmptyArray(data) ? null : data),
      withStatusesAtom(),
      withCache({ swr: false }),
      withErrorAtom()
    )
  }))
)
const methodsControl = atom(null, "methodsControl").pipe(
  withAssign((_, name) => ({
    updateMethod: action((ctx, method: StoreMethod["id"], value: Partial<StoreMethodExtended>) => {
      const existsMethod = methodsAtom.get(ctx, method)
      if (existsMethod) {
        methodsAtom.set(ctx, method, { ...existsMethod, ...value })
      }
    }),
    update: reatomAsync(async (ctx, id: StoreMethod["id"], key: string, value: boolean | string) => {
      const body = { key, value }

      try {
        const methodValue = methodsAtom.get(ctx, id)?.value
        invariant(methodValue, "Method value is not defined");

        methodsControl.updateMethod(ctx, id, {
          meta: { isLoading: true },
          [key]: value
        });

        const result = await client
          .raw.post<ExtractApiData<"postPrivatedStoreMethodsEditByMethod">["data"]>(`/privated/store/methods/edit/${methodValue}`, {
            json: body
          })

        methodsControl.updateMethod(ctx, id, {
          meta: { isLoading: false },
          [key]: value
        })

        return { id, result }
      } catch (e) {
        methodsControl.updateMethod(ctx, id, {
          meta: { isLoading: false },
          [key]: typeof value === 'boolean' ? !value : value
        })

        throw e;
      }
    }, {
      name: `${name}.update`,
      onFulfill: (ctx, { result, id }) => {
        methods.fetch.cacheAtom.reset(ctx);

        methods.fetch.dataAtom(ctx, (state) => {
          if (!state) return null;
          return state.map(m => m.id === id ? { ...m, ...result } : m);
        })
      },
      onReject: (_, e) => notifyAboutRestrictRole(e)
    }).pipe(
      withStatusesAtom(),
      withErrorAtom()
    )
  }))
)

export const methodsModel = () => {
  return {
    methodsControl,
    methods,
    getMethodIsLoading
  }
}
