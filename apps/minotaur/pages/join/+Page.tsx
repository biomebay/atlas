import { useAtom } from "@reatom/npm-react"
import { PageHeaderImage } from "@/shared/ui/header-image"
import { Typography } from "@/shared/ui/typography"
import { getStaticImage } from "@/shared/lib/helpers"
import { translate } from "@/shared/locales/helpers"
import { createPageModel } from "@/shared/lib/events"
import { JoinForm } from "@/shared/components/app/join/components/join-form"
import { resetJoin } from "@/shared/components/app/join/models/join.model"

const STEPS = [
  { title: "team.join.step-1-title", text: "team.join.step-1-text" },
  { title: "team.join.step-2-title", text: "team.join.step-2-text" },
  { title: "team.join.step-3-title", text: "team.join.step-3-text" },
] as const

const page = createPageModel({
  name: "join",
  hooks: {
    onDisconnect: (ctx) => resetJoin(ctx),
  },
})

const mapImage = getStaticImage("arts/6.jpg")

const Steps = () => (
  <div className="grid grid-cols-3 gap-2 sm:gap-3">
    {STEPS.map((step, index) => (
      <div key={step.title} className="flex flex-col gap-2 rounded-xl bg-neutral-900 p-3 sm:p-4">
        <span className="flex size-7 items-center justify-center rounded-full bg-green-500/15 text-xs font-semibold text-green-300 sm:size-8 sm:text-sm">
          {index + 1}
        </span>
        <Typography className="text-xs font-semibold text-neutral-100 sm:text-sm">
          {translate[step.title]()}
        </Typography>
        <Typography className="hidden text-xs leading-relaxed text-neutral-500 sm:block">
          {translate[step.text]()}
        </Typography>
      </div>
    ))}
  </div>
)

export default function Page() {
  useAtom(page.dataAtom)

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 pt-4 pb-24 sm:pb-4">
      <PageHeaderImage img={mapImage} />
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold">{translate["team.join.badge"]()}</h1>
          <p className="text-sm text-neutral-400">{translate["team.join.description"]()}</p>
        </div>
        <Steps />
        <JoinForm />
      </div>
    </div>
  )
}
