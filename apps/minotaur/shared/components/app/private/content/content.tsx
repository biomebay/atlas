import { ActionsHeaderSlot } from "../shared/components/actions-header"
import { newsSection } from "./news"
import { bannersSection } from "./banners"
import { eventsSection } from "./events"
import { landsSection } from "./lands"
import { tasksSection } from "./tasks"
import { RulesPanel } from "./rules"
import { FaqPanel } from "./faq"
import { type PanelTab } from "../shared/models/tabs.model"
import { createTabbedPanel, type TabSection } from "../shared/models/factories/tabbed-panel"
import { type ActionParent } from "../shared/models/actions.model"
import { translate } from "@/shared/locales/helpers"

type ContentTab = Extract<ActionParent, "news" | "banner" | "event" | "lands" | "task"> | "rules" | "faq"

const CONTENT_TABS: PanelTab<ContentTab>[] = [
  { value: "news", title: translate["panel.news"]() },
  { value: "banner", title: translate["panel.banners"]() },
  { value: "event", title: translate["panel.events"]() },
  { value: "lands", title: translate["panel.lands"]() },
  { value: "task", title: translate["panel.tasks"]() },
  { value: "rules", title: translate["panel.rules"]() },
  { value: "faq", title: translate["panel.faq"]() },
]

const CONTENT_SECTIONS: Record<ContentTab, TabSection> = {
  news: {
    title: translate["panel.news"](),
    subtitle: translate["panel.subtitles.news"](),
    action: <ActionsHeaderSlot actionKey="news" />,
    render: () => <newsSection.Wrapper />,
  },
  banner: {
    title: translate["panel.banners"](),
    subtitle: translate["panel.subtitles.banners"](),
    action: <ActionsHeaderSlot actionKey="banner" />,
    render: () => <bannersSection.Wrapper />,
  },
  event: {
    title: translate["panel.events"](),
    subtitle: translate["panel.subtitles.events"](),
    action: <ActionsHeaderSlot actionKey="event" />,
    render: () => <eventsSection.Wrapper />,
  },
  lands: {
    title: translate["panel.lands"](),
    subtitle: translate["panel.subtitles.lands"](),
    action: <ActionsHeaderSlot actionKey="lands" />,
    render: () => <landsSection.Wrapper />,
  },
  task: {
    title: translate["panel.tasks"](),
    subtitle: translate["panel.subtitles.tasks"](),
    action: <ActionsHeaderSlot actionKey="task" />,
    render: () => <tasksSection.Wrapper />,
  },
  rules: {
    title: translate["panel.rules"](),
    subtitle: translate["panel.subtitles.rules"](),
    render: () => <RulesPanel />,
  },
  faq: {
    title: translate["panel.faq"](),
    subtitle: translate["panel.subtitles.faq"](),
    render: () => <FaqPanel />,
  },
}

const contentPanel = createTabbedPanel({
  name: "contentTab",
  tabs: CONTENT_TABS,
  fallback: "news",
  manifestKey: "content",
  sections: CONTENT_SECTIONS,
})

export const Content = contentPanel.Panel
