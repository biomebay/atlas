import { Link } from "../../../config/link/link"
import { env } from "@/shared/env"
import { Logotype } from "./logotype"
import { Icon } from "@/shared/ui/icon"
import { type AtomState } from "@reatom/framework"
import { reatomComponent } from "@reatom/npm-react"
import { socialsAtom } from "@/shared/models/shared.model"
import { ProjectFooter, type SiteFooterSocial } from "@repo/ui"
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

const WIKI_URL = "https://wiki.fasberry.fun"

export const Footer = reatomComponent(({ ctx }) => {
  const data = getHrefs(ctx.spy(socialsAtom));

  const socials: SiteFooterSocial[] = []
  if (data.discordHref) {
    socials.push({
      label: translate["support.discord"](),
      href: data.discordHref,
      icon: <Icon name="sprite:social-discord" className="size-[18px]" />,
    })
  }
  if (data.telegramHref) {
    socials.push({
      label: translate["support.telegram"](),
      href: data.telegramHref,
      icon: <Icon name="sprite:social-telegram" className="size-[18px]" />,
    })
  }

  return (
    <ProjectFooter
      className="pb-[calc(5rem+env(safe-area-inset-bottom,0px))]"
      linkComponent={Link}
      logo={
        <div className="h-14 w-full">
          <Logotype />
        </div>
      }
      labels={{
        project: {
          title: translate["shared.footer.project.title"](),
          news: translate["shared.footer.project.news"](),
          team: translate["shared.footer.project.team"](),
          servers: translate["shared.footer.project.servers"](),
          rules: translate["shared.footer.project.rules"](),
        },
        game: {
          title: translate["shared.footer.game.title"](),
          map: translate["shared.footer.game.map"](),
          store: translate["shared.footer.game.store"](),
          ratings: translate["shared.footer.game.ratings"](),
          wiki: translate["shared.footer.game.wiki"](),
        },
        help: {
          title: translate["shared.footer.help.title"](),
          support: translate["shared.footer.help.support"](),
          report: translate["shared.footer.help.report"](),
          contacts: translate["shared.footer.help.contacts"](),
          privacy: translate["shared.footer.help.privacy"](),
        },
      }}
      urls={{
        app: "",
        landing: env.VITE_LANDING_URL,
        api: env.VITE_API_URL,
        wiki: WIKI_URL,
      }}
      socials={socials}
      warning={translate["shared.footer.warning"]()}
    />
  )
}, "Footer")
