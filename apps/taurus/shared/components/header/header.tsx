import { createEffect, For, lazy, on, onCleanup, onMount, Show } from "solid-js";
import { Portal } from "solid-js/web";
import { Menu } from "@ark-ui/solid/menu";
import { Link } from "@/shared/components/link";
import { env } from "@/shared/env";
import { getStaticObject } from "@/shared/lib/helpers";
import { reatomComponent } from "@/shared/lib/reatom";
import { useAtomAccessor } from "@/shared/lib/utils";
import { resolveVersionHref } from "@/shared/lib/site-version";
import { pageState } from "@/shared/models/page.model";
import { translate } from "@/shared/locales/helpers";
import { ClientOnly } from "vike-solid/ClientOnly";
import { tv } from "tailwind-variants";
import { menuVariant } from "../../ui/menu";
import { SettingsTrigger } from "../settings/settings";
import {
  closeHeaderMenu,
  createMainHeaderLinks,
  finishCloseHeaderMenu,
  headerIcons,
  headerMenuState,
  logoImage,
  openHeaderMenu,
  type MainHeaderLink,
} from "./header.model";

const APP_URL = env.VITE_APP_URL;
const CLOSE_ANIMATION_FALLBACK_MS = 250;

const bgImage = getStaticObject("minecraft/static", "cracked_polished_blacked.webp");
const chestOpenedImage = getStaticObject("minecraft/icons", "chest_opened.webp");
const chestClosedImage = getStaticObject("minecraft/icons", "chest_closed.webp");

const HeaderMenuPanel = lazy(() =>
  import("./header-menu").then((module) => ({
    default: module.HeaderInventoryMenu,
  })),
);

const HeaderMenu = reatomComponent(({ ctx }) => {
  const isOpenAtom = useAtomAccessor(headerMenuState.isOpen);
  const isClosingAtom = useAtomAccessor(headerMenuState.isClosing);
  const urlParsed = useAtomAccessor(pageState.urlParsed);
  let previousOverflow: string | null = null;

  createEffect(on(
    () => urlParsed()?.pathname,
    (path, previous) => {
      if (path && previous && path !== previous) closeHeaderMenu(ctx);
    },
    { defer: true },
  ));

  createEffect(on(isClosingAtom, (closing) => {
    if (!closing || typeof window === "undefined") return;
    const timeout = window.setTimeout(
      () => finishCloseHeaderMenu(ctx),
      CLOSE_ANIMATION_FALLBACK_MS,
    );
    onCleanup(() => window.clearTimeout(timeout));
  }));

  createEffect(() => {
    if (typeof document === "undefined") return;

    if (isOpenAtom()) {
      if (previousOverflow === null) previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    } else if (previousOverflow !== null) {
      document.body.style.overflow = previousOverflow;
      previousOverflow = null;
    }
  });

  onMount(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== "Escape" ||
        !isOpenAtom() ||
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }
      event.preventDefault();
      closeHeaderMenu(ctx);
    };
    window.addEventListener("keydown", onKeyDown);
    onCleanup(() => window.removeEventListener("keydown", onKeyDown));
  });

  onCleanup(() => {
    if (typeof document !== "undefined" && previousOverflow !== null) {
      document.body.style.overflow = previousOverflow;
    }
  });

  const chestStatusImage = () =>
    isOpenAtom() ? chestOpenedImage : chestClosedImage;

  return (
    <>
      <button
        type="button"
        aria-label={isOpenAtom() ? translate["header.close"]() : translate["header.menu"]()}
        aria-expanded={isOpenAtom() && !isClosingAtom()}
        aria-controls="header-menu"
        onClick={() => {
          if (isClosingAtom()) return;
          if (isOpenAtom()) closeHeaderMenu(ctx);
          else openHeaderMenu(ctx);
        }}
        class="xl:hidden absolute top-2 right-4 z-60 flex
          cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 outline-none
          focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <img
          src={chestStatusImage()}
          class="size-11 [image-rendering:pixelated]"
          classList={{ "chest-pop": isOpenAtom() }}
          alt=""
          width={44}
          height={44}
        />
      </button>
      <Show when={isOpenAtom()}>
        <ClientOnly>
          <HeaderMenuPanel />
        </ClientOnly>
      </Show>
    </>
  );
}, "HeaderMenu");

const anchorVariant = tv({
  base: `
    relative duration-150 ease-in
    group-data-[state=closed]:rotate-180 group-data-[state=closed]:-top-1
    group-data-[state=open]:rotate-0 group-data-[state=open]:top-1
  `,
});

const headerItemVariant = tv({
  base: `flex items-center gap-1 text-neutral-200`,
  slots: {
    label: `text-sm`,
  },
});

const HeaderItemMenu = (props: MainHeaderLink) => {
  const urlParsed = useAtomAccessor(pageState.urlParsed);
  const pathname = () => urlParsed()?.pathname ?? "/";

  if (!("childs" in props)) {
    const href = () => resolveVersionHref(pathname(), props.href);
    const isActive = () => pathname() === href();

    return (
      <Link
        href={href()}
        class="flex items-center gap-1 text-neutral-200"
      >
        <Show when={isActive()}>
          <img
            src={headerIcons.play}
            width={20}
            alt=""
            height={20}
            draggable={false}
            loading="eager"
          />
        </Show>
        <span class={headerItemVariant().label()}>{props.name}</span>
      </Link>
    );
  }

  return (
    <Menu.Root>
      <Menu.Trigger class={menuVariant.trigger({ class: "group" })}>
        <span class={headerItemVariant().base()}>
          <span class={headerItemVariant().label()}>{props.name}</span>
          <span class={anchorVariant()}>^</span>
        </span>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content class={menuVariant.content({ class: "flex flex-col gap-2 w-full min-w-50" })}>
            <For each={props.childs}>
              {(child) => (
                <Menu.Item value={child.name} class={headerItemVariant().base()}>
                  <Link href={child.href} class="tr">
                    <span class={headerItemVariant().label()}>{child.name}</span>
                  </Link>
                </Menu.Item>
              )}
            </For>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
};

export const Header = () => (
  <div
    class="header flex h-16 items-center justify-between fixed top-0 w-full bg-repeat-x z-50 px-2 xl:absolute xl:px-8"
    style={{ "background-size": "160px", "background-image": `url(${bgImage})` }}
  >
    <Link
      href="/"
      class="bg-transparent cursor-pointer flex h-full w-fit items-center gap-2 text-neutral-100 duration-150 hover:text-white"
    >
      <img
        src={logoImage}
        draggable={false}
        width={40}
        height={40}
        class="size-10 shrink-0 rounded-[10px]"
        alt=""
      />
      <div class="flex h-10 items-end">
        <span class="font-pixy text-3xl leading-6">{translate["header.brand"]()}</span>
      </div>
    </Link>
    <div class="absolute inset-y-0 left-1/2 hidden -translate-x-1/2 items-center gap-8 xl:flex">
      <For each={createMainHeaderLinks()}>
        {(item) => <HeaderItemMenu {...item} />}
      </For>
    </div>
    <div class="hidden xl:flex items-center gap-4 pr-4">
      <Link
        href={APP_URL}
        class="text-sm font-medium text-neutral-200 duration-150 hover:text-white"
      >
        {translate["header.links.account"]()}
      </Link>
      <SettingsTrigger />
    </div>
    <HeaderMenu />
  </div>
);
