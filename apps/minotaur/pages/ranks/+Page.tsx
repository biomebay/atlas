import { useAtom } from "@reatom/npm-react"
import { PageHeaderImage } from "@/shared/ui/header-image"
import { getStaticImage } from "@/shared/lib/helpers"
import { createPageModel } from "@/shared/lib/events"
import { Ranks } from "@/shared/components/app/ranks/components/ranks"
import { ranksFetch } from "@/shared/components/app/ranks/models/ranks.model"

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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6">
      <PageHeaderImage img={ranksImage} imgAlign="center" />
      <Ranks />
    </div>
  )
}
