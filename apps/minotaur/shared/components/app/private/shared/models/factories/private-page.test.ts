import { createCtx } from "@reatom/framework"
import { describe, expect, it, vi } from "vitest"
import { currentUserState } from "@/shared/models/current-user/index.model"
import { createPrivatePageModel } from "./private-page"

const setPermissions = (ctx: ReturnType<typeof createCtx>, permissions: string[]) => {
  currentUserState(ctx, { meta: { permissions } } as never)
}

describe("createPrivatePageModel", () => {
  it("connects only when the permission is granted", () => {
    const connect = vi.fn()
    const page = createPrivatePageModel({
      name: "test.private.allowed",
      permission: "roles.read",
      connect,
    })
    const ctx = createCtx()
    setPermissions(ctx, ["roles.read"])

    const unsubscribe = ctx.subscribe(page.dataAtom, () => {})

    expect(connect).toHaveBeenCalledTimes(1)
    unsubscribe()
  })

  it("skips connect without the permission", () => {
    const connect = vi.fn()
    const page = createPrivatePageModel({
      name: "test.private.denied",
      permission: "roles.read",
      connect,
    })
    const ctx = createCtx()
    setPermissions(ctx, [])

    const unsubscribe = ctx.subscribe(page.dataAtom, () => {})

    expect(connect).not.toHaveBeenCalled()
    unsubscribe()
  })

  it("runs disconnect cleanup", () => {
    const disconnect = vi.fn()
    const page = createPrivatePageModel({
      name: "test.private.cleanup",
      disconnect,
    })
    const ctx = createCtx()

    const unsubscribe = ctx.subscribe(page.dataAtom, () => {})
    unsubscribe()

    expect(disconnect).toHaveBeenCalledTimes(1)
  })
})
