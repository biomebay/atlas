import { useAtom } from "@reatom/npm-react"
import { PERMISSION } from "@repo/shared/types/gen/api/permissions"
import { translate } from "@/shared/locales/helpers"
import { anticheat } from "@/shared/components/app/private/players/anticheat/models/anticheat.model"
import { createPrivatePageModel } from "@/shared/components/app/private/shared/models/factories/private-page"
import { SectionWrapper, WithHeader } from "@/shared/components/app/private/shared/components/ui"
import { Typography } from "@/shared/ui/typography"
import { AnticheatPanel } from "@/shared/components/app/private/players/anticheat/anticheat"

const page = createPrivatePageModel({
  name: "private.anticheat",
  permission: PERMISSION.anticheatRead,
  connect: (ctx) => {
    anticheat.fetch(ctx)
  },
  disconnect: (ctx) => {
    anticheat.fetch.abort(ctx)
  },
})

export default function Page() {
  useAtom(page.dataAtom)

  return (
    <SectionWrapper className="flex flex-col gap-2 w-full h-full">
      <WithHeader
        title={translate["panel.anticheat"]()}
        subtitle={translate["panel.subtitles.anticheat"]()}
      />
      <Typography color="gray" className="max-w-4xl text-xs leading-5">
        {translate["panel.anticheat.note"]()}
      </Typography>
      <AnticheatPanel />
    </SectionWrapper>
  )
}
