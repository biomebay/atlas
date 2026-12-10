import { createCtx } from "@reatom/framework"
import { describe, expect, it } from "vitest"
import { currentUserState } from "@/shared/models/current-user/index.model"
import { createTabbedPanel } from "./tabbed-panel"

type Tab = "first" | "second"

const panel = createTabbedPanel<Tab>({
  name: "test.tabs",
  tabs: [
    { value: "first", title: "First" },
    { value: "second", title: "Second", permissions: ["roles.read"] },
  ],
  fallback: "first",
  sections: {
    first: { title: "First", render: () => null },
    second: { title: "Second", render: () => null },
  },
})

const setPermissions = (ctx: ReturnType<typeof createCtx>, permissions: string[]) => {
  currentUserState(ctx, { meta: { permissions } } as never)
}

describe("createTabbedPanel", () => {
  it("starts on the fallback tab", () => {
    const ctx = createCtx()
    expect(ctx.get(panel.tabAtom)).toBe("first")
  })

  it("falls back when the tab permission is missing", () => {
    const ctx = createCtx()
    setPermissions(ctx, [])
    panel.tabAtom(ctx, "second")

    expect(ctx.get(panel.activeAtom)).toBe("first")
  })

  it("keeps the tab when the permission is granted", () => {
    const ctx = createCtx()
    setPermissions(ctx, ["roles.read"])
    panel.tabAtom(ctx, "second")

    expect(ctx.get(panel.activeAtom)).toBe("second")
  })

  it("normalizes the URL atom to the allowed tab", () => {
    const ctx = createCtx()
    setPermissions(ctx, [])
    panel.tabAtom(ctx, "second")

    panel.normalize(ctx)
    expect(ctx.get(panel.tabAtom)).toBe("first")
  })
})
