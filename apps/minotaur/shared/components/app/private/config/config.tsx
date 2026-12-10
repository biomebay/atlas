import { WithHeader } from "../shared/components/ui"
import { ActionsHeaderSlot } from "../shared/components/actions-header"
import { Options } from "./options"
import { Roles } from "./roles"
import { SocialsPanel } from "./socials"
import { dictionariesSection } from "./dictionaries"
import { Servers } from "./servers"
import { type PanelTab } from "../shared/models/tabs.model"
import { createTabbedPanel, type TabSection } from "../shared/models/factories/tabbed-panel"
import { translate } from "@/shared/locales/helpers"

type ConfigTab = "general" | "socials" | "roles" | "dictionaries" | "servers"

const CONFIG_TABS: PanelTab<ConfigTab>[] = [
  { value: "general", title: translate["panel.main"]() },
  { value: "socials", title: translate["panel.socials"]() },
  { value: "roles", title: translate["panel.roles"]() },
  { value: "dictionaries", title: translate["panel.dictionary"]() },
  { value: "servers", title: translate["panel.servers"]() },
]

const CONFIG_SECTIONS: Record<ConfigTab, TabSection> = {
  general: {
    title: translate["panel.main"](),
    subtitle: translate["panel.subtitles.main"](),
    render: () => (
      <div className="flex flex-col gap-1 w-full">
        <WithHeader title={translate["panel.global-settings"]()} subtitle={translate["panel.subtitles.globalSettings"]()} />
        <Options />
      </div>
    ),
  },
  socials: {
    title: translate["panel.socials"](),
    subtitle: translate["panel.subtitles.socials"](),
    render: () => <SocialsPanel />,
  },
  roles: {
    title: translate["panel.roles"](),
    subtitle: translate["panel.subtitles.roles"](),
    render: () => <Roles />,
  },
  dictionaries: {
    title: translate["panel.dictionary"](),
    subtitle: translate["panel.subtitles.dictionaries"](),
    action: <ActionsHeaderSlot actionKey="dictionaries" />,
    render: () => <dictionariesSection.Wrapper />,
  },
  servers: {
    title: translate["panel.servers"](),
    subtitle: translate["panel.subtitles.servers"](),
    render: () => <Servers />,
  },
}

const configPanel = createTabbedPanel({
  name: "configTab",
  tabs: CONFIG_TABS,
  fallback: "general",
  manifestKey: "config",
  sections: CONFIG_SECTIONS,
})

export const Config = configPanel.Panel
