import { useAtom } from "@reatom/npm-react"
import { PERMISSION } from "@repo/shared/types/gen/api/permissions"
import { history } from "@/shared/components/app/private/players/moderation/models/history.model"
import { createPrivatePageModel } from "@/shared/components/app/private/shared/models/factories/private-page"
import { HistoryList } from "@/shared/components/app/private/players/moderation/history"
import { PanelSection } from "@/shared/components/app/private/shared/components/panel-section"
import { translate } from "@/shared/locales/helpers"

const page = createPrivatePageModel({
  name: "private.moderation",
  permission: PERMISSION.historyRead,
  connect: (ctx) => {
    history.connect(ctx)
    history.fetch(ctx)
  },
  disconnect: (ctx) => {
    history.disconnect(ctx)
    history.fetch.abort(ctx)
    history.loadMore.abort(ctx)
  },
})

export default function Page() {
  useAtom(page.dataAtom)

  return (
    <div className="flex flex-col gap-2 w-full h-full">
      <PanelSection title={translate["panel.history"]()} subtitle={translate["panel.subtitles.history"]()}>
        <HistoryList />
      </PanelSection>
    </div>
  )
}
