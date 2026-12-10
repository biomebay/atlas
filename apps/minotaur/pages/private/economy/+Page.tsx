import { EconomyPanel } from "@/shared/components/app/private/economy/economy"
import { WithHeader } from "@/shared/components/app/private/shared/components/ui"
import { translate } from "@/shared/locales/helpers"

export default function Page() {
  return (
    <div className="flex flex-col gap-2 w-full h-full">
      <WithHeader
        title={translate["panel.economy"]()}
        subtitle={translate["panel.subtitles.economy"]()}
      />
      <EconomyPanel />
    </div>
  )
}
