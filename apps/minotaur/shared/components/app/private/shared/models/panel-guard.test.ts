import { describe, expect, it } from "vitest"
import type { PageContextServer } from "vike/types"
import { guardPanelPage } from "./panel-guard"

const manifest = {
  guards: {
    "/private": ["config.panel.read"],
    "/private/analytics": ["metrics.read"],
  },
}

const snapshot = (permissions: string[], withManifest = true) => ({
  currentUser: { data: { meta: { permissions } } },
  ...(withManifest ? { panelManifest: { data: manifest } } : {}),
})

const run = (permissions: string[], path: string, withManifest = true) => {
  const pageCtx = { snapshot: snapshot(permissions, withManifest) } as unknown as PageContextServer

  try {
    guardPanelPage(pageCtx, path)
    return null
  } catch (error) {
    const abort = (error as { _pageContextAbort?: { _urlRedirect?: { url: string } } })._pageContextAbort

    return abort?._urlRedirect?.url ?? "unexpected"
  }
}

describe("guardPanelPage", () => {
  it("redirects a guest to the home page", () => {
    expect(run([], "/private/analytics")).toBe("/")
  })

  it("requires the base panel permission", () => {
    expect(run(["metrics.read"], "/private/analytics")).toBe("/")
  })

  it("allows a page when one of its permissions is granted", () => {
    expect(run(["config.panel.read", "metrics.read"], "/private/analytics")).toBeNull()
  })

  it("redirects to the panel root when the page permission is missing", () => {
    expect(run(["config.panel.read"], "/private/analytics")).toBe("/private/")
  })

  it("allows the panel root without a manifest", () => {
    expect(run(["config.panel.read"], "/private/", false)).toBeNull()
  })

  it("fails closed for a section without a manifest", () => {
    expect(run(["config.panel.read"], "/private/analytics", false)).toBe("/private/")
  })

  it("fails closed for an unknown path", () => {
    expect(run(["config.panel.read"], "/private/unknown")).toBe("/private/")
  })

  it("normalizes a trailing slash", () => {
    expect(run(["config.panel.read", "metrics.read"], "/private/analytics/")).toBeNull()
  })
})
