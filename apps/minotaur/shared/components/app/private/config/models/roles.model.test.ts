import { createCtx } from "@reatom/framework"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { get, put } = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }))

vi.mock("@/shared/lib/client-wrapper", () => ({
  client: { get, put, raw: { get: vi.fn(), post: vi.fn() } },
}))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import {
  permission, roleDeletedPermsAtom, roleEditableAtom, roleNewPermsAtom,
  rolePermissions, saveChangesAction,
} from "./roles.model"

const permissionRef = (id: number, name: "roles.read" | "roles.update" | "players.read") => ({ id, name })

const payload = {
  role_id: 1,
  all: [permissionRef(1, "roles.read"), permissionRef(2, "roles.update"), permissionRef(3, "players.read")],
  accessed: [permissionRef(1, "roles.read")],
  restricted: [permissionRef(2, "roles.update"), permissionRef(3, "players.read")],
}

beforeEach(() => {
  get.mockReset()
  put.mockReset()
})

describe("role permissions", () => {
  it("loads the server split and exposes restricted permissions", async () => {
    const ctx = createCtx()
    get.mockResolvedValue(payload)

    roleEditableAtom(ctx, { id: 1, name: "moderator" })

    await vi.waitFor(() => expect(get).toHaveBeenCalledWith(
      "/privated/role/{id}/permissions",
      expect.objectContaining({ params: { path: { id: 1 } } }),
    ))
    await vi.waitFor(() => expect(ctx.get(rolePermissions.fetch.dataAtom)).toEqual(payload))
    expect(ctx.get(permission.availablePerms)).toEqual(payload.restricted)
  })

  it("saves additions and removals in one request", async () => {
    const ctx = createCtx()
    put.mockResolvedValue({ added: 1, removed: 1 })
    roleEditableAtom(ctx, { id: 1, name: "moderator" })
    roleNewPermsAtom(ctx, [permissionRef(2, "roles.update")])
    roleDeletedPermsAtom(ctx, [permissionRef(1, "roles.read")])

    await saveChangesAction(ctx)

    expect(put).toHaveBeenCalledWith("/privated/role/{id}/permissions", {
      params: { path: { id: 1 } },
      json: { add: [2], remove: [1] },
    })
    expect(ctx.get(roleNewPermsAtom)).toEqual([])
    expect(ctx.get(roleDeletedPermsAtom)).toEqual([])
  })
})
