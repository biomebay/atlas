import { Link } from '@/shared/components/link';
import { env } from '@/shared/env';
import { getStaticObject } from '@/shared/lib/helpers';
import { For } from 'solid-js';
import { translate } from '../locales/helpers';

const API_URL = env.VITE_API_URL.replace(/\/+$/, '');
const bedrockImage = getStaticObject("minecraft", "static/bedrock.webp");

type FooterLink = {
  name: string;
  href: string;
  external?: boolean;
};

const createFooterLinks = (): FooterLink[] => ([
  { name: translate["footer.links.privacy"](), href: `${API_URL}/misc/privacy`, external: true },
  { name: translate["footer.links.terms"](), href: `${API_URL}/misc/terms`, external: true },
  { name: translate["footer.links.contacts"](), href: '/support' },
  { name: translate["footer.links.credits"](), href: '/credits' },
]);

export const Footer = () => {
  return (
    <footer
      class={`flex flex-col justify-center items-center gap-6 pt-12 pb-[calc(4.5rem_+_env(safe-area-inset-bottom,0px))] sm:pb-6`}
      style={{ "background-size": '160px', "background-image": `url(${bedrockImage})` }}
    >
      <nav
        aria-label={translate["footer.navigation"]()}
        class="responsive mx-auto flex flex-wrap items-center justify-center gap-x-6"
      >
        <For each={createFooterLinks()}>
          {(item) => (
            <Link
              href={item.href}
              target={item.external ? "_blank" : undefined}
              rel={item.external ? "noreferrer" : undefined}
              class="inline-flex min-h-10 items-center justify-center px-1 text-center text-sm text-neutral-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {item.name}
            </Link>
          )}
        </For>
      </nav>
      <div class="responsive mx-auto">
        <p class="text-center text-sm leading-5 text-neutral-400">
          {translate["footer.copyright"]()}
        </p>
      </div>
    </footer>
  );
};
