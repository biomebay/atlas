import { reatomComponent } from "@reatom/npm-react"
import { settingsState } from "../models/settings.model"
import type { JSX } from "react"
import { SettingsAccount } from "./settings-account"
import { SettingsNavigationMobile } from "./settings-navigation"
import { SettingsLanguage } from "./settings-language"
import { SettingsDevices } from "./settings-devices"
import { SettingsMainSecurity } from "./settings-security"
// Temporarily disabled: social connections are not exposed yet.
// import { SettingsMainConnections } from "./settings-connections"
import { SettingsStore } from "./settings-store"
import { SettingsAppearance } from "./settings-appearance"

const SETTINGS_NODES: Partial<Record<string, Record<string, () => JSX.Element>>> = {
  main: {
    account: SettingsAccount,
    devices: SettingsDevices,
    security: SettingsMainSecurity,
    // connections: SettingsMainConnections,
    store: SettingsStore
  },
  app: {
    appearance: SettingsAppearance,
    language: SettingsLanguage
  }
}

const MOBILE_ANIMATION = {
  forward: "animate-in fade-in slide-in-from-right duration-200",
  back: "animate-in fade-in slide-in-from-left duration-200",
} as const

export const SettingsContentMobile = reatomComponent(({ ctx }) => {
  const target = ctx.spy(settingsState.target)
  const direction = ctx.spy(settingsState.direction)
  const child = target.child
  const Component = child ? SETTINGS_NODES[target.parent]?.[child] : null
  const animation = direction ? MOBILE_ANIMATION[direction] : ""

  return (
    <div
      key={`${target.parent}/${child ?? "root"}`}
      data-no-drag
      className={`flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto ${animation} motion-reduce:animate-none`}
    >
      {Component ? <Component /> : <SettingsNavigationMobile />}
    </div>
  )
}, "SettingsContentMobile")

export const SettingsContentDesktop = reatomComponent(({ ctx }) => {
  const child = ctx.spy(settingsState.target)?.child;
  if (!child) return null;

  const parent = ctx.spy(settingsState.target).parent
  const node = SETTINGS_NODES[parent]
  if (!node) return null;

  const Component = node[child];
  return Component ? <Component /> : null;
}, "SettingsContent")
