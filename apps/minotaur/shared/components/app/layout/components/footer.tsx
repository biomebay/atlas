import { Link } from "../../../config/link/link"
import { env } from "@/shared/env"
import { Logotype } from "./logotype"
import { type AtomState } from "@reatom/framework"
import { reatomComponent } from "@reatom/npm-react"
import { socialsAtom } from "@/shared/models/shared.model"
import { SiteFooter, type SiteFooterColumn, type SiteFooterSocial } from "@repo/ui"
import { translate } from "@/shared/locales/helpers"

const getHrefs = (data: AtomState<typeof socialsAtom>) => {
  let telegramHref: string | undefined;
  let discordHref: string | undefined;

  for (let i = 0; i < data.length; i++) {
    const item = data[i];

    if (item.value === 'tg') {
      telegramHref = item.href;
    } else if (item.value === 'ds') {
      discordHref = item.href;
    }

    if (telegramHref && discordHref) break;
  }

  return { telegramHref, discordHref }
}

const createLandingUrl = (path: string) => `${env.VITE_LANDING_URL}${path}`

export const Footer = reatomComponent(({ ctx }) => {
  const data = getHrefs(ctx.spy(socialsAtom));

  const columns: SiteFooterColumn[] = [
    {
      title: translate["shared.footer.project.title"](),
      links: [
        { label: translate["shared.footer.project.news"](), href: "/news" },
        { label: translate["shared.footer.project.team"](), href: "/join" },
        { label: translate["shared.footer.project.servers"](), href: createLandingUrl("/servers") },
        { label: translate["shared.footer.project.rules"](), href: createLandingUrl("/rules") },
      ],
    },
    {
      title: translate["shared.footer.game.title"](),
      links: [
        { label: translate["shared.footer.game.map"](), href: "/map" },
        { label: translate["shared.footer.game.store"](), href: "/store" },
        { label: translate["shared.footer.game.ratings"](), href: "/ratings" },
        { label: translate["shared.footer.game.wiki"](), href: "https://wiki.fasberry.fun" },
      ],
    },
    {
      title: translate["shared.footer.help.title"](),
      links: [
        { label: translate["shared.footer.help.support"](), href: createLandingUrl("/support") },
        { label: translate["shared.footer.help.report"](), href: "/report" },
        { label: translate["shared.footer.help.contacts"](), href: "https://api.fasberry.fun/misc/contacts" },
        { label: translate["shared.footer.help.privacy"](), href: "https://api.fasberry.fun/misc/privacy" },
      ],
    },
  ]

  const socials: SiteFooterSocial[] = []
  if (data.discordHref) {
    socials.push({ label: translate["support.discord"](), href: data.discordHref, icon: "discord" })
  }
  if (data.telegramHref) {
    socials.push({ label: translate["support.telegram"](), href: data.telegramHref, icon: "telegram" })
  }

  return (
    <SiteFooter
      className="pb-[calc(6rem_+_env(safe-area-inset-bottom,0px))]"
      linkComponent={Link}
      logo={
        <div className="h-14 w-full">
          <Logotype />
        </div>
      }
      columns={columns}
      socials={socials}
      warning={translate["shared.footer.warning"]()}
    />
  )
}, "Footer")
