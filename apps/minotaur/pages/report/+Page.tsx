import { reatomComponent } from "@reatom/npm-react"
import { clsx } from "cnfast"
import { CardWithBorder } from "@/shared/ui/card-with-border"
import { Icon, type IconName } from "@/shared/ui/icon"
import { PageHeaderImage } from "@/shared/ui/header-image"
import { Typography } from "@/shared/ui/typography"
import { Link } from "@/shared/components/config/link/link"
import { socialsAtom } from "@/shared/models/shared.model"
import { getStaticImage } from "@/shared/lib/helpers"
import { translate } from "@/shared/locales/helpers"

const reportImage = getStaticImage("arts/6.jpg")

const InfoCard = ({ icon, title, items }: {
  icon: IconName
  title: string
  items: string[]
}) => (
  <CardWithBorder contentClassName="p-4 sm:p-5">
    <div className="flex items-center gap-2">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg
        bg-neutral-800 text-neutral-300">
        <Icon name={icon} className="size-4" />
      </span>
      <Typography className="text-base font-semibold text-neutral-50">{title}</Typography>
    </div>
    <ul className="mt-3 flex flex-col gap-2">
      {items.map((item) => (
        <li key={item} className="flex gap-2 text-sm text-neutral-400">
          <Icon name="sprite:check" className="mt-0.5 size-4 shrink-0 text-green-400" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  </CardWithBorder>
)

const ContactCardBody = ({ icon, title, hint, accent }: {
  icon: IconName
  title: string
  hint: string
  accent?: boolean
}) => (
  <CardWithBorder contentClassName="flex items-center gap-3 p-4 duration-150 group-hover:bg-neutral-800">
    <span className={clsx(
      "flex size-10 shrink-0 items-center justify-center rounded-xl",
      accent ? "bg-green-500/15 text-green-400" : "bg-neutral-800 text-neutral-300",
    )}>
      <Icon name={icon} className="size-5" />
    </span>
    <span className="flex min-w-0 flex-1 flex-col">
      <Typography className="truncate font-semibold text-neutral-50">{title}</Typography>
      <Typography color="gray" className="truncate text-sm">{hint}</Typography>
    </span>
    <Icon
      name="sprite:chevron-right"
      className="size-4 shrink-0 text-neutral-600 duration-150 group-hover:translate-x-0.5
        group-hover:text-neutral-400"
    />
  </CardWithBorder>
)

const ContactCard = ({ href, icon, title, hint, accent, external }: {
  href: string
  icon: IconName
  title: string
  hint: string
  accent?: boolean
  external?: boolean
}) => {
  const body = <ContactCardBody icon={icon} title={title} hint={hint} accent={accent} />

  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className="group block">
        {body}
      </a>
    )
  }

  return <Link href={href} className="group block">{body}</Link>
}

const ReportContent = reatomComponent(({ ctx }) => {
  const socials = ctx.spy(socialsAtom)
  const telegram = socials.find((social) => social.value === "tg")?.href
  const discord = socials.find((social) => social.value === "ds")?.href

  return (
    <>
      <header className="flex flex-col gap-3">
        <span className="w-fit rounded-lg bg-green-500/15 px-2 py-0.5 text-[11px] font-semibold
          uppercase tracking-wide text-green-400">
          {translate["report.badge"]()}
        </span>
        <h1 className="text-2xl font-bold sm:text-3xl">
          {translate["report.title"]()}
        </h1>
        <Typography className="max-w-3xl text-lg text-neutral-400">
          {translate["report.description"]()}
        </Typography>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        <InfoCard
          icon="sprite:ban"
          title={translate["report.what-title"]()}
          items={[
            translate["report.what-1"](),
            translate["report.what-2"](),
            translate["report.what-3"](),
          ]}
        />
        <InfoCard
          icon="sprite:checks"
          title={translate["report.include-title"]()}
          items={[
            translate["report.include-1"](),
            translate["report.include-2"](),
            translate["report.include-3"](),
            translate["report.include-4"](),
          ]}
        />
      </div>
      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <Typography className="text-lg font-semibold text-neutral-50">
            {translate["report.contact-title"]()}
          </Typography>
          <Typography color="gray" className="text-sm">
            {translate["report.tip"]()}
          </Typography>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {discord && (
            <ContactCard
              href={discord}
              icon="sprite:brand-discord"
              title="Discord"
              hint={translate["report.discord"]()}
              accent
              external
            />
          )}
          {telegram && (
            <ContactCard
              href={telegram}
              icon="sprite:brand-telegram"
              title="Telegram"
              hint={translate["report.telegram"]()}
              external
            />
          )}
          <ContactCard
            href="/rules"
            icon="sprite:book"
            title={translate["report.rules"]()}
            hint={translate["report.rules-hint"]()}
          />
        </div>
      </section>
    </>
  )
}, "ReportContent")

export default function Page() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 pb-24 sm:pb-6">
      <PageHeaderImage img={reportImage} imgAlign="center" />
      <ReportContent />
    </div>
  )
}
