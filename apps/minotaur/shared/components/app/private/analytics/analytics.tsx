import { PanelSection } from "../shared/components/panel-section"
import { PlayersMetrics } from "./players-metrics"
import { BuildMetrics } from "./build-metrics"
import { type PanelTab } from "../shared/models/tabs.model"
import { createTabbedPanel, type TabSection } from "../shared/models/factories/tabbed-panel"
import { Icon } from "@/shared/ui/icon"
import { Typography } from "@/shared/ui/typography"
import { translate } from "@/shared/locales/helpers"
import { env } from "@/shared/env"

type AnalyticsTab = "players" | "builds"

const ANALYTICS_TABS: PanelTab<AnalyticsTab>[] = [
  { value: "players", title: translate["panel.players"]() },
  { value: "builds", title: translate["panel.infrastructure"]() },
]

const ANALYTICS_SECTIONS: Record<AnalyticsTab, TabSection> = {
  players: {
    title: translate["panel.players"](),
    subtitle: translate["panel.subtitles.analyticsPlayers"](),
    render: () => <PlayersMetrics />,
  },
  builds: {
    title: translate["panel.infrastructure"](),
    subtitle: translate["panel.subtitles.analyticsBuilds"](),
    render: () => <BuildMetrics />,
  },
}

const EXTERNAL_SERVICES = [
  { title: "Umami", description: translate["panel.web-analytics"](), href: env.VITE_UMAMI_URL },
  { title: "Portainer", description: translate["panel.containers"](), href: env.VITE_PORTAINER_URL },
  { title: "Gotify", description: translate["panel.alerts"](), href: env.VITE_GOTIFY_URL },
]

const ExternalServices = () => (
  <PanelSection title={translate["panel.external-services"]()} subtitle={translate["panel.subtitles.externalServices"]()}>
    <div className="grid gap-2 sm:grid-cols-3">
      {EXTERNAL_SERVICES.map((service) => (
        <a
          key={service.title}
          href={service.href}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between gap-2 rounded-xl border border-neutral-800 px-3 py-2 duration-150 hover:bg-neutral-800/60"
        >
          <div className="flex flex-col">
            <Typography className="text-sm font-semibold">{service.title}</Typography>
            <Typography color="gray" className="text-xs">{service.description}</Typography>
          </div>
          <Icon name="sprite:external-link" className="size-4 text-neutral-500" />
        </a>
      ))}
    </div>
  </PanelSection>
)

const analyticsPanel = createTabbedPanel({
  name: "analyticsTab",
  tabs: ANALYTICS_TABS,
  fallback: "players",
  manifestKey: "analytics",
  sections: ANALYTICS_SECTIONS,
  footer: <ExternalServices />,
})

export const Analytics = analyticsPanel.Panel
