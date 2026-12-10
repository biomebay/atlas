import { describe, expect, it } from "vitest"
import { hasTabAccess } from "./tabs.model"

describe("hasTabAccess", () => {
  it("allows a tab without permissions", () => {
    expect(hasTabAccess({ value: "general", title: "General" }, [])).toBe(true)
  })

  it("allows a tab with an empty permission list", () => {
    expect(hasTabAccess({ value: "general", title: "General", permissions: [] }, [])).toBe(true)
  })

  it("requires one of the listed permissions", () => {
    const tab = { value: "roles", title: "Roles", permissions: ["roles.read" as const] }

    expect(hasTabAccess(tab, [])).toBe(false)
    expect(hasTabAccess(tab, ["roles.read"])).toBe(true)
  })
})
