import { For, Show } from "solid-js";
import { Link } from "@/shared/components/link";
import { Typography } from "@/shared/ui/typography";
import { sectionVariant } from "@/shared/styles/variants";
import { getStaticObject } from "@/shared/lib/helpers";
import { track } from "@/shared/lib/umami";
import { translate } from "@/shared/locales/helpers";
import {
  BlockControls,
  BlockSubtitle,
  BlockTitle,
  useBlockHidden,
} from "@/shared/components/edit/section-block";

const socialsImage = getStaticObject("arts", "bzzvanet-newyork.webp");

const createSocialItems = () => [
  {
    name: "Discord",
    href: "/discord",
    description: translate["contacts.items.discord.description"](),
  },
  {
    name: "Telegram",
    href: "/telegram",
    description: translate["contacts.items.telegram.description"](),
  },
];

export const SocialsSectionV2 = () => {
  const hidden = useBlockHidden("share");

  return (
    <Show when={!hidden()}>
      <div id="share" class={sectionVariant()} data-art-parallax>
        <div class="absolute top-0 right-0 left-0 overflow-hidden h-full">
          <img
            src={socialsImage}
            alt=""
            loading="lazy"
            class="art-parallax-media w-full h-full object-cover object-center brightness-70"
          />
          <div class="v2-socials-scrim absolute inset-0" />
        </div>
        <div class="responsive z-1 flex flex-col gap-6 sm:gap-8">
          <div class="flex flex-col gap-1" data-v2-reveal>
            <BlockTitle
              id="share"
              fallback={translate["contacts.title"]()}
              class="text-xl sm:text-3xl lg:text-4xl"
            />
            <BlockSubtitle
              id="share"
              fallback={translate["contacts.subtitle"]()}
              class="text-sm sm:text-base"
            />
            <BlockControls id="share" />
          </div>

          <div class="v2-socials-boards">
            <For each={createSocialItems()}>
              {(item) => (
                <Link
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() =>
                    track("cta:social", {
                      network: item.name.toLowerCase(),
                      from: "socials",
                    })
                  }
                  class="v2-social-board transparent-achievement-panel"
                  data-v2-card
                  data-v2-reveal
                >
                  <span class="v2-social-board-rivets" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  <div class="v2-social-board-top">
                    <Typography color="white" class="v2-social-board-name">
                      {item.name}
                    </Typography>
                    <span class="v2-social-board-arrow" aria-hidden="true">
                      ↗
                    </span>
                  </div>
                  <Typography color="gray" class="v2-social-board-desc">
                    {item.description}
                  </Typography>
                  <div class="v2-social-board-bottom">
                    <span class="button v2-social-board-cta">
                      {translate["contacts.item-title"]()} {item.name}
                    </span>
                    <span
                      class="v2-social-board-online"
                      aria-hidden="true"
                    >
                      <span class="v2-social-board-dot" />
                      {translate["contacts.server-list.online"]()}
                    </span>
                  </div>
                </Link>
              )}
            </For>
          </div>
        </div>
      </div>
    </Show>
  );
};
