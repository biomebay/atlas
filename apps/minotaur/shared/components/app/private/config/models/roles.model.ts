import { client } from "@/shared/lib/client-wrapper"
import { isEmptyArray } from "@/shared/lib/utils"
import { reatomAsync, withCache, withDataAtom, withErrorAtom, withStatusesAtom } from "@reatom/framework"
import { notifyAboutRestrictRole } from "../../shared/models/actions.model"
import { toast } from "sonner"
import { action, atom } from "@reatom/framework"
import { withAssign, withReset } from "@reatom/framework"
import { translate } from "@/shared/locales/helpers"

export type RolesPayload = ExtractApiData<"getPrivatedRoleList">["data"];
export type RolePayload = RolesPayload[number]
export type RolePermission = ExtractApiData<"getPrivatedRoleByIdPermissions">["data"]["all"][number]

export const rolesList = {
  fetch: reatomAsync(async (ctx) => {
    return await ctx.schedule(() => client.get("/privated/role/list"))
  }, {
    name: "rolesList.fetch",
    onReject: (_, e) => notifyAboutRestrictRole(e)
  }).pipe(
    withDataAtom(null, (_, data) => isEmptyArray(data) ? null : data),
    withCache({ swr: false }),
    withStatusesAtom(),
    withErrorAtom()
  )
}

export const rolePermissions = {
  fetch: reatomAsync(async (ctx, roleId: number) => {
    return await ctx.schedule(() => client.get("/privated/role/{id}/permissions", {
      signal: ctx.controller.signal,
      params: { path: { id: roleId } },
    }))
  }, {
    name: "rolePermissions.fetch",
    onReject: (_, e) => notifyAboutRestrictRole(e),
  }).pipe(
    withDataAtom(null),
    withCache({ swr: false }),
    withStatusesAtom(),
    withErrorAtom(),
  )
}

export const roleEditableAtom = atom<RolePayload | null>(null, "roleEditable").pipe(withReset())
export const rolesIsEditableAtom = atom((ctx) => !!ctx.spy(roleEditableAtom), "rolesIsEditable")

roleEditableAtom.onChange((ctx, state) => {
  if (!state) return;
  rolePermissions.fetch(ctx, state.id)
})

export const roleNewPermsAtom = atom<RolePermission[]>([], "roleNewPerms").pipe(withReset())
export const roleDeletedPermsAtom = atom<RolePermission[]>([], "roleDeletedPerms").pipe(withReset())

export const getPermIsSelectedAtom = (id: number) => atom((ctx) => ctx.spy(roleNewPermsAtom).some(t => t.id === id))
export const getDeletedPermIsSelectedAtom = (id: number) => atom((ctx) => ctx.spy(roleDeletedPermsAtom).some(p => p.id === id))

export const permission = atom(null, "permission").pipe(
  withAssign((_, name) => ({
    addNewPermAction: action((ctx, payload: RolePermission) => {
      roleNewPermsAtom(ctx, (state) => state.some((item) => item.id === payload.id) ? state : [...state, payload])
    }, `${name}.addNewPermAction`),
    deleteNewPermAction: action((ctx, id: number) => {
      roleNewPermsAtom(ctx, (state) => state.filter(item => item.id !== id))
    }, `${name}.deletePermAction`),
    addDeletedPermAction: action((ctx, payload: RolePermission) => {
      roleDeletedPermsAtom(ctx, (state) => state.some((item) => item.id === payload.id) ? state : [...state, payload])
    }, `${name}.addDeletedPermAction`),
    addDeletedPermRoleAction: action((ctx, id: number) => {
      roleDeletedPermsAtom(ctx, (state) => state.filter(item => item.id !== id))
    }, `${name}.addDeletedPermRoleAction`),
    availablePerms: atom<RolePermission[]>((ctx) => {
      return ctx.spy(rolePermissions.fetch.dataAtom)?.restricted ?? []
    }, "roleAvailablePerms")
  }))
)

export const saveChangesIsValidAtom = atom((ctx) => {
  const toAdd = ctx.spy(roleNewPermsAtom).length >= 1;
  const toDelete = ctx.spy(roleDeletedPermsAtom).length >= 1;
  return toAdd || toDelete
}, "saveChangesIsValid")

export const saveChangesAction = reatomAsync(async (ctx) => {
  const roleId = ctx.get(roleEditableAtom)?.id;

  if (!roleId) throw new Error("Role id is not defined")

  const add = ctx.get(roleNewPermsAtom).map((permission) => permission.id)
  const remove = ctx.get(roleDeletedPermsAtom).map((permission) => permission.id)

  if (add.length === 0 && remove.length === 0) throw new Error("Events is empty")

  return await client.put("/privated/role/{id}/permissions", {
    params: { path: { id: roleId } },
    json: { add, remove },
  })
}, {
  name: "saveChangesAction",
  onFulfill: (ctx) => {
    const roleId = ctx.get(roleEditableAtom)?.id
    toast.success(translate["panel.changes-applied"]())
    roleNewPermsAtom.reset(ctx)
    roleDeletedPermsAtom.reset(ctx)
    rolePermissions.fetch.cacheAtom.reset(ctx)
    if (roleId) rolePermissions.fetch(ctx, roleId)
  },
  onReject: (_, e) => notifyAboutRestrictRole(e)
}).pipe(
  withStatusesAtom(),
  withErrorAtom()
)

export const getRoleIsSelectedRoleAtom = (id: number) => atom((ctx) => ctx.spy(roleEditableAtom)?.id === id)

export const toggleRoleEditAction = action((ctx, roleToEdit: RolePayload) => {
  roleEditableAtom(ctx, (state) =>
    state && state.id === roleToEdit.id ? null : roleToEdit
  )
}, "toggleEditAction")
