import { apiKeysSection } from "@/shared/components/app/private/system/api-keys"
import { ActionsHeaderSlot } from "@/shared/components/app/private/shared/components/actions-header"
import { PanelSection } from "@/shared/components/app/private/shared/components/panel-section"
import { translate } from "@/shared/locales/helpers"

export default function Page() {
  return (
    <div className="flex flex-col gap-2 w-full h-full">
      <PanelSection
        title={translate["panel.api-keys"]()}
        subtitle={translate["panel.subtitles.apiKeys"]()}
        parent="api"
        action={<ActionsHeaderSlot actionKey="api" />}
      >
        <apiKeysSection.Wrapper />
      </PanelSection>
    </div>
  )
}
