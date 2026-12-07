import { describe, expect, it } from "vitest"
import { buildAuthRedirect, getNextPath, withAuthNext } from "./auth-redirect"

describe("withAuthNext", () => {
  it("appends an encoded next path", () => {
    expect(withAuthNext("/auth", "/wallet")).toBe("/auth?next=%2Fwallet")
    expect(withAuthNext("/auth/forgot", "/wallet?tab=orders")).toBe(
      "/auth/forgot?next=%2Fwallet%3Ftab%3Dorders"
    )
  })

  it("keeps an existing query", () => {
    expect(withAuthNext("/auth?type=login", "/store")).toBe(
      "/auth?type=login&next=%2Fstore"
    )
  })

  it("drops unsafe or empty destinations", () => {
    expect(withAuthNext("/auth", null)).toBe("/auth")
    expect(withAuthNext("/auth", "")).toBe("/auth")
    expect(withAuthNext("/auth", "https://evil.test")).toBe("/auth")
    expect(withAuthNext("/auth", "//evil.test")).toBe("/auth")
    expect(withAuthNext("/auth", "/auth?next=%2Fwallet")).toBe("/auth")
  })
})

describe("buildAuthRedirect", () => {
  it("preserves the path and its search", () => {
    expect(buildAuthRedirect("/menu", "")).toBe("/auth?next=%2Fmenu")
    expect(buildAuthRedirect("/store", "?page=2")).toBe(
      "/auth?next=%2Fstore%3Fpage%3D2"
    )
  })
})

describe("getNextPath", () => {
  it("returns only safe next values", () => {
    expect(getNextPath({ next: "/wallet" })).toBe("/wallet")
    expect(getNextPath({ next: "https://evil.test" })).toBeNull()
    expect(getNextPath({ next: "//evil.test" })).toBeNull()
    expect(getNextPath({ next: "/auth" })).toBeNull()
    expect(getNextPath({})).toBeNull()
  })
})
