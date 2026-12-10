import { UsersBody } from "@/shared/components/app/private/players/users/users-body"
import { UsersHeader } from "@/shared/components/app/private/players/users/users-header"
import { SectionWrapper, WithHeader } from "@/shared/components/app/private/shared/components/ui"
import { users, usersRoles } from "@/shared/components/app/private/players/users/models/users.model"
import { createPageModel } from "@/shared/lib/events"
import { useAtom } from "@reatom/npm-react"
import { translate } from "@/shared/locales/helpers"

const page = createPageModel({
  name: "users",
  hooks: {
    onConnect: (ctx) => {
      users.fetch(ctx)
      usersRoles.fetch(ctx)
    },
    onDisconnect: (ctx) => {
      users.fetch.abort(ctx)
      usersRoles.fetch.abort(ctx)
    }
  }
})

export default function Page() {
  useAtom(page.dataAtom)

  return (
    <div className="flex flex-col gap-2 w-full h-full">
      <WithHeader
        title={translate["panel.players"]()}
        subtitle={translate["panel.subtitles.users"]()}
      />
      <UsersHeader />
      <SectionWrapper className="flex flex-col gap-2 relative w-full">
        <UsersBody />
      </SectionWrapper>
    </div>
  )
}
