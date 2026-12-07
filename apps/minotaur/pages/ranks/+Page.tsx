import { useAtom } from "@reatom/npm-react"
import { PageHeaderImage } from "@/shared/ui/header-image"
import { getStaticImage } from "@/shared/lib/helpers"
import { createPageModel } from "@/shared/lib/events"
import { Hero, RanksContent } from "@/shared/components/app/ranks/components/ranks"
import { ranksFetch } from "@/shared/components/app/ranks/models/ranks.model"
import { Typography } from "@/shared/ui/typography"
import { translate } from "@/shared/locales/helpers"

const ranksImage = getStaticImage("arts/looking.jpg")

const page = createPageModel({
  name: "ranks",
  hooks: {
    onConnect: (ctx) => {
      ranksFetch(ctx)
    },
    onDisconnect: (ctx) => {
      ranksFetch.abort(ctx)
    },
  },
})

export default function Page() {
  useAtom(page.dataAtom)

  return (
    <div className="flex flex-col gap-6 w-full">
      <PageHeaderImage img={ranksImage} imgAlign="center" />
      <div className="flex flex-col gap-6">
        <Hero />
        <RanksContent />
        <Typography className="text-center text-xs text-neutral-500">
          {translate["ranks.footer"]()}
        </Typography>
      </div>
    </div>
  )
}
