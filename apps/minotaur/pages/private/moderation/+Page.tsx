import { useAtom } from "@reatom/npm-react"
import { createPageModel } from "@/shared/lib/events"
import { currentUserState } from "@/shared/models/current-user/index.model"
import { HISTORY_READ_PERMISSION } from "@/shared/consts/permissions"
import { history } from "@/shared/components/app/private/models/history.model"
import { HistoryList } from "@/shared/components/app/private/components/history"
import { PanelSection } from "@/shared/components/app/private/components/panel-section"
import { translate } from "@/shared/locales/helpers"

const page = createPageModel({
  name: "private.moderation",
  hooks: {
    onConnect: (ctx) => {
      const permissions = ctx.get(currentUserState.perms) ?? []
      if (!permissions.includes(HISTORY_READ_PERMISSION)) return

      history.connect(ctx)
      history.fetch(ctx)
    },
    onDisconnect: (ctx) => {
      history.disconnect(ctx)
      history.fetch.abort(ctx)
      history.loadMore.abort(ctx)
    }
  }
})

export default function Page() {
  useAtom(page.dataAtom)

  return (
    <div className="flex flex-col gap-4 w-full h-full">
      <PanelSection title={translate["panel.history"]()}>
        <HistoryList />
      </PanelSection>
    </div>
  )
}
