import { ProjectFooter, type SiteFooterSocial } from '@repo/ui';

import { publicEnv } from '@/lib/env/public';
import { getLocale } from '@/lib/i18n/locale';
import { m } from '@/paraglide/messages';

function SocialGlyph({ name }: { name: 'discord' | 'telegram' }) {
  return (
    <span
      aria-hidden
      className="block size-[18px] bg-current"
      style={{
        mask: `url(/social-${name}.svg) center / contain no-repeat`,
        WebkitMask: `url(/social-${name}.svg) center / contain no-repeat`,
      }}
    />
  );
}

const URLS = {
  app: 'https://app.fasberry.fun',
  landing: 'https://fasberry.fun',
  api: 'https://api.fasberry.fun',
  wiki: publicEnv.siteUrl,
};

export async function Footer() {
  const locale = await getLocale();

  const socials: SiteFooterSocial[] = [
    {
      label: m['footer.social.discord']({}, { locale }),
      href: `${URLS.api}/misc/discord`,
      icon: <SocialGlyph name="discord" />,
    },
    {
      label: m['footer.social.telegram']({}, { locale }),
      href: `${URLS.api}/misc/telegram`,
      icon: <SocialGlyph name="telegram" />,
    },
  ];

  return (
    <ProjectFooter
      logo={
        <a href={publicEnv.siteUrl} className="flex h-14 w-fit items-center gap-2">
          <img
            src="/favicon-full.png"
            alt=""
            width={40}
            height={40}
            className="size-10 shrink-0 object-contain"
          />
          <span className="flex items-baseline gap-1.5 self-end font-[PIXY] text-3xl">
            Biomebay
            <span className="relative top-[0.16em] text-base text-neutral-400">wiki</span>
          </span>
        </a>
      }
      labels={{
        project: {
          title: m['footer.project.title']({}, { locale }),
          news: m['footer.project.news']({}, { locale }),
          team: m['footer.project.team']({}, { locale }),
          servers: m['footer.project.servers']({}, { locale }),
          rules: m['footer.project.rules']({}, { locale }),
        },
        game: {
          title: m['footer.game.title']({}, { locale }),
          map: m['footer.game.map']({}, { locale }),
          store: m['footer.game.store']({}, { locale }),
          ratings: m['footer.game.ratings']({}, { locale }),
          wiki: m['footer.game.wiki']({}, { locale }),
        },
        help: {
          title: m['footer.help.title']({}, { locale }),
          support: m['footer.help.support']({}, { locale }),
          report: m['footer.help.report']({}, { locale }),
          contacts: m['footer.help.contacts']({}, { locale }),
          privacy: m['footer.help.privacy']({}, { locale }),
        },
      }}
      urls={URLS}
      socials={socials}
      warning={m['footer.warning']({}, { locale })}
    />
  );
}
