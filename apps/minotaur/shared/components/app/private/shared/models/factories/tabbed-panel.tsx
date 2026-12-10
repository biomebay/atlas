import type { ReactNode } from "react"
import { reatomComponent, useUpdate } from "@reatom/npm-react"
import type { Ctx } from "@reatom/framework"
import { cn } from "cnfast"
import { PanelTabs, PanelTabsSkeleton } from "../../components/panel-tabs"
import { PanelSection } from "../../components/panel-section"
import { createTabAtom, type PanelTab } from "../tabs.model"
import { createActiveTab } from "./active-tab"
import { actions, actionsState } from "../actions.model"
import { panelManifest, panelManifestState } from "../panel-manifest.model"
import { translate } from "@/shared/locales/helpers"

export type TabSection = {
  render: () => ReactNode
} & (
  | {
    bare: true
    title?: never
    subtitle?: never
    parent?: never
    action?: never
  }
  | {
    bare?: false
    title: string
    subtitle?: string
    parent?: string
    action?: ReactNode
  }
)

type ManifestTabs = ExtractApiData<"getPrivatedPanelManifest">["data"]["tabs"]
type ManifestTabKey = keyof ManifestTabs

const translateKey = (key: string, fallback: string) => {
  const message = (translate as unknown as Record<string, (() => string) | undefined>)[key]
  return message?.() ?? fallback
}

const mergeTabs = <T extends string>(
  base: readonly PanelTab<T>[],
  manifestTabs: ManifestTabs[ManifestTabKey] | undefined,
): PanelTab<T>[] => {
  if (!manifestTabs) return [...base]

  const byValue = new Map(manifestTabs.map((tab) => [tab.value, tab]))

  if (import.meta.env.DEV) {
    const missing = base.filter((tab) => !byValue.has(tab.value)).map((tab) => tab.value)

    if (missing.length > 0) {
      console.warn(`[panel] tabs missing from manifest: ${missing.join(", ")}`)
    }
  }

  return base.map((tab) => {
    const manifestTab = byValue.get(tab.value)
    if (!manifestTab) return tab

    return {
      value: tab.value,
      title: translateKey(manifestTab.titleKey, tab.title),
      permissions: manifestTab.permissions,
    }
  })
}

export type TabbedPanelConfig<T extends string> = {
  name: string
  tabs: readonly PanelTab<T>[]
  fallback: T
  manifestKey?: ManifestTabKey
  sections: Record<T, TabSection>
  /** Rendered after the active section. */
  footer?: ReactNode
  className?: string
  onMount?: (ctx: Ctx) => void
}

/**
 * URL-backed tabs with permission fallback, a separate tabs control and a
 * separate section renderer. The shell never subscribes to the active tab.
 */
export function createTabbedPanel<T extends string>(config: TabbedPanelConfig<T>) {
  const tabAtom = createTabAtom(config.name, config.tabs, config.fallback)

  /** No tabs until the manifest filters them; static tabs are the error fallback. */
  const tabsFor = (ctx: Ctx) => {
    const manifest = ctx.spy!(panelManifestState)

    if (!config.manifestKey) return config.tabs
    if (!manifest) {
      return ctx.spy!(panelManifest.fetch.statusesAtom).isRejected ? config.tabs : []
    }

    return mergeTabs(config.tabs, manifest.tabs[config.manifestKey])
  }

  const active = createActiveTab({
    name: config.name,
    tabAtom,
    tabs: tabsFor,
  })

  const Tabs = reatomComponent(({ ctx }) => {
    const tab = ctx.spy(tabAtom)
    const manifest = ctx.spy(panelManifestState)
    const rejected = ctx.spy(panelManifest.fetch.statusesAtom).isRejected

    if (config.manifestKey && !manifest && !rejected) {
      return <PanelTabsSkeleton count={config.tabs.length} />
    }

    return (
      <PanelTabs
        tabs={tabsFor(ctx)}
        value={tab}
        onChange={(value) => {
          if (ctx.get(actionsState.type) !== "view") actions.goBack(ctx)
          tabAtom(ctx, value)
        }}
      />
    )
  }, `${config.name}.Tabs`)

  const Section = reatomComponent(({ ctx }) => {
    const tab = ctx.spy(active.activeAtom)

    useUpdate((ctx) => active.normalize(ctx), [tab])

    if (!tab) return null

    const section = config.sections[tab]

    if (section.bare) return <>{section.render()}</>

    const meta = ctx.spy(panelManifestState)?.sections.find((item) => item.key === tab)
    const title = meta ? translateKey(meta.titleKey, section.title) : section.title
    const subtitle = meta?.subtitleKey
      ? translateKey(meta.subtitleKey, section.subtitle ?? "")
      : section.subtitle
    const parent = meta?.parent ?? section.parent

    return (
      <PanelSection
        title={title}
        subtitle={subtitle}
        parent={parent}
        action={section.action}
      >
        {section.render()}
      </PanelSection>
    )
  }, `${config.name}.Section`)

  const Panel = reatomComponent(() => {
    useUpdate((ctx) => config.onMount?.(ctx), [])

    return (
      <div className={cn("flex flex-col gap-2 w-full h-full", config.className)}>
        <Tabs />
        <Section />
        {config.footer}
      </div>
    )
  }, `${config.name}.Panel`)

  return {
    tabAtom,
    activeAtom: active.activeAtom,
    normalize: active.normalize,
    Tabs,
    Section,
    Panel,
  }
}
