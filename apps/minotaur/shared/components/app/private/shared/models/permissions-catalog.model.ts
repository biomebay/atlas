import { client } from "@/shared/lib/client-wrapper"
import { reatomAsync, withCache, withDataAtom, withErrorAtom, withStatusesAtom } from "@reatom/framework"
import { notifyAboutRestrictRole } from "./actions.model"

export type PermissionCatalogItem = ExtractApiData<"getPrivatedPermissionsListAll">["data"][number]

export const permissionsCatalog = {
  fetch: reatomAsync(async (ctx) => {
    return await ctx.schedule(() => client.get("/privated/permissions/list/all", {
      signal: ctx.controller.signal,
    }))
  }, {
    name: "permissionsCatalog.fetch",
    onReject: (_, error) => notifyAboutRestrictRole(error),
  }).pipe(
    withDataAtom([] as PermissionCatalogItem[]),
    withCache({ swr: false }),
    withStatusesAtom(),
    withErrorAtom(),
  ),
}
