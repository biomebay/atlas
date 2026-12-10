import { describe, expect, it } from "vitest"
import { createSectionRegistry } from "./section-registry"

const registry = createSectionRegistry<"news" | "banner">([
  {
    actionKey: "news",
    header: { view: () => "news-view" },
  },
  {
    actionKey: "banner",
  },
])

describe("createSectionRegistry", () => {
  it("returns the header component for an action key and mode", () => {
    expect(registry.headerFor("news", "view")?.()).toBe("news-view")
    expect(registry.headerFor("news", "edit")).toBeUndefined()
  })

  it("returns nothing for an action key without a header", () => {
    expect(registry.headerFor("banner", "view")).toBeUndefined()
  })
})
