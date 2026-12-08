import { Link } from '@/shared/components/link';
import { getStaticObject } from '@/shared/lib/helpers';
import { For } from 'solid-js';
import { translate } from '../locales/helpers';

const createFooterLinks = () => ([
  { name: translate["footer.links.privacy"](), href: '/info/privacy' },
  { name: translate["footer.links.terms"](), href: '/info/terms' },
  { name: translate["footer.links.contacts"](), href: '/info/contacts' },
  { name: translate["footer.links.credits"](), href: '/credits' },
]);

const bedrockImage = getStaticObject("minecraft", "static/bedrock.webp")

export const Footer = () => {
  return (
    <footer
      class={`flex flex-col justify-center items-center gap-6 pt-12 pb-[calc(4.5rem_+_env(safe-area-inset-bottom,0px))] sm:pb-6`}
      style={{ "background-size": '160px', "background-image": `url(${bedrockImage})` }}
    >
      <div class="flex flex-col justify-center items-center lg:flex-row responsive gap-2 mx-auto">
        <For each={createFooterLinks()}>
          {(item, idx) => (
            <>
              <Link href={item.href}>
                <p>{item.name}</p>
              </Link>
              {idx() < createFooterLinks.length - 1 &&
                <span class="text-neutral-400 hidden lg:block mx-2">&</span>
              }
            </>
          )}
        </For>
      </div>
      <div class="flex flex-col items-center justify-center gap-2 responsive mx-auto">
        <p class="text-center">
          {translate["footer.copyright"]()}
        </p>
      </div>
    </footer>
  );
};
