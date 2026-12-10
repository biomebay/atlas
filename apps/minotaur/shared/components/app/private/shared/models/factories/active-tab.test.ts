import { atom, createCtx } from "@reatom/framework"
import { describe, expect, it } from "vitest"
import { currentUserState } from "@/shared/models/current-user/index.model"
import { createActiveTab } from "./active-tab"
import type { PanelTab } from "../tabs.model"

type Tab = "players" | "builds" | "secret"

const TABS: PanelTab<Tab>[] = [
  { value: "players" as const, title: "Players" },
  { value: "builds" as const, title: "Builds", permissions: ["metrics.read"] },
  { value: "secret" as const, title: "Secret", permissions: ["roles.read"] },
]

const setup = () => {
  const tabAtom = atom<Tab>("players", "test.tab")
  const tab = createActiveTab({ name: "test.tab", tabAtom, tabs: TABS })

  return { tabAtom, tab }
}

const setPermissions = (ctx: ReturnType<typeof createCtx>, permissions: string[]) => {
  currentUserState(ctx, { meta: { permissions } } as never)
}

describe("createActiveTab", () => {
  it("keeps a tab the role can read", () => {
    const ctx = createCtx()
    const { tabAtom, tab } = setup()
    setPermissions(ctx, ["metrics.read"])
    tabAtom(ctx, "builds")

    expect(ctx.get(tab.activeAtom)).toBe("builds")
  })

  it("falls back to the first allowed tab", () => {
    const ctx = createCtx()
    const { tabAtom, tab } = setup()
    setPermissions(ctx, ["metrics.read"])
    tabAtom(ctx, "secret")

    expect(ctx.get(tab.activeAtom)).toBe("players")
  })

  it("normalizes the URL atom to the allowed tab", () => {
    const ctx = createCtx()
    const { tabAtom, tab } = setup()
    setPermissions(ctx, ["metrics.read"])
    tabAtom(ctx, "secret")

    tab.normalize(ctx)

    expect(ctx.get(tabAtom)).toBe("players")
  })

  it("keeps a public tab available without permissions", () => {
    const ctx = createCtx()
    const { tabAtom, tab } = setup()
    setPermissions(ctx, [])
    tabAtom(ctx, "secret")

    expect(ctx.get(tab.activeAtom)).toBe("players")
  })
})
