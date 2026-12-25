import { Link } from "@/shared/components/link";
import { Menu } from '@ark-ui/solid/menu'
import { Portal } from "solid-js/web"
import { Typography } from "@/shared/ui/typography";
import { useAtom } from "@reatom/npm-solid-js";
import { createEffect, For, lazy, on, Show } from "solid-js";
import { pageState } from "@/shared/models/page.model";
import { Drawer, DrawerContent, DrawerTrigger } from "@/shared/ui/drawer";
import { getStaticObject } from "@/shared/lib/helpers";
import { ClientOnly } from "vike-solid/ClientOnly";
import {
  expImage, logoImage, createMainHeaderLinks, headerDrawerState,
  type MainHeaderLink
} from "./header.model";
import { tv } from "tailwind-variants";
import { menuVariant } from "../../ui/menu";
import { cn, useAtomAccessor } from "../../lib/utils";
import { resolveVersionHref } from "@/shared/lib/site-version";
import { translate } from "../../locales/helpers";
import { SettingsTrigger } from "../settings/settings";
import { env } from "@/shared/env";

const APP_URL = env.VITE_APP_URL;

const bgImage = getStaticObject("minecraft/static", "cracked_polished_blacked.webp")

const HeaderDrawerContent = lazy(() => import("./header-drawer")
  .then(m => ({ default: m.HeaderDrawerContent })))

const chestOpenedImage = getStaticObject("minecraft/icons", "chest_opened.webp")
const chestClosedImage = getStaticObject("minecraft/icons", "chest_closed.webp")

const HeaderDrawer = () => {
  const [isOpenAtom, setIsOpenAtom] = useAtom(headerDrawerState.isOpen)
  const urlParsed = useAtomAccessor(pageState.urlParsed)

  // Vike swaps the page without unmounting the layout, so the drawer has to
  // close itself when the path changes.
  createEffect(on(() => urlParsed()?.pathname, (path, previous) => {
    if (path && previous && path !== previous) setIsOpenAtom(false)
  }, { defer: true }))

  const chestStatusImage = () => isOpenAtom() ? chestOpenedImage : chestClosedImage

  return (
    <Drawer
      open={isOpenAtom()}
      onOpenChange={(open) => setIsOpenAtom(open)}
      modal
    >
      <DrawerTrigger
        aria-label={translate["header.menu"]()}
        aria-expanded={isOpenAtom()}
        aria-controls="header-menu"
        class="xl:hidden absolute top-2 right-4 z-60 flex cursor-pointer items-center gap-1.5"
      >
        <img
          src={chestStatusImage()}
          class="size-11"
          classList={{ "chest-pop": isOpenAtom() }}
          alt=""
          width={44}
          height={44}
        />
      </DrawerTrigger>
      <DrawerContent
        id="header-menu"
        class="xl:hidden flex flex-col items-start justify-between w-full"
      >
        <ClientOnly>
          <HeaderDrawerContent />
        </ClientOnly>
      </DrawerContent>
    </Drawer>
  );
}

const anchorVariant = tv({
  base: `
    relative duration-150 ease-in
    group-data-[state=closed]:rotate-180 group-data-[state=closed]:-top-1
    group-data-[state=open]:rotate-0 group-data-[state=open]:top-1
  `
})

const headerItemVariant = tv({
  base: `flex items-center gap-1 text-neutral-200`,
  slots: {
    label: `text-sm`
  }
})

const HeaderItemMenu = (props: MainHeaderLink) => {
  const urlParsed = useAtomAccessor(pageState.urlParsed);

  const pathname = () => urlParsed()?.pathname
  const href = () => props.href ? resolveVersionHref(pathname(), props.href) : "";
  const isActive = () => Boolean(href()) && pathname() === href();

  return (
    <Show
      when={props.href}
      fallback={
        <Menu.Root>
          <Menu.Trigger class={menuVariant.trigger({ class: "group" })}>
            <div class={cn(headerItemVariant().base(), props.class)}>
              <Typography class={headerItemVariant().label()}>{props.name}</Typography>
              <Show when={props.childs}>
                <span class={anchorVariant()}>^</span>
              </Show>
            </div>
          </Menu.Trigger>
          <Portal>
            <Menu.Positioner>
              <Menu.Content class={menuVariant.content({ class: "flex flex-col gap-2 w-full min-w-50" })}>
                <Show when={props.childs}>
                  {(childs) => (
                    <For each={childs()}>
                      {(child) => (
                        <Menu.Item value={child.name} class={headerItemVariant().base()}>
                          <Link href={child.href} class="tr">
                            <p class={headerItemVariant().label()}>{child.name}</p>
                          </Link>
                        </Menu.Item>
                      )}
                    </For>
                  )}
                </Show>
              </Menu.Content>
            </Menu.Positioner>
          </Portal>
        </Menu.Root>
      }
    >
      {(_href) => (
        <Link
          href={href()}
          class={cn("flex items-center gap-1 text-neutral-200", props.class)}
        >
          <Show when={isActive()}>
            <img
              src={expImage}
              width={20}
              alt=""
              height={20}
              draggable={false}
              loading="eager"
            />
          </Show>
          <Typography class={headerItemVariant().label()}>{props.name}</Typography>
          <Show when={props.childs}>
            <span class={anchorVariant()}>^</span>
          </Show>
        </Link>
      )}
    </Show>
  )
}

export const Header = () => {
  return (
    <div
      class={`header flex h-16 items-center justify-between fixed top-0 w-full bg-repeat-x z-50 px-4 xl:absolute xl:px-8`}
      style={{ "background-size": '160px', "background-image": `url(${bgImage})` }}
    >
      <Link
        href="/"
        class="bg-transparent cursor-pointer flex h-full w-fit items-center gap-2 text-neutral-100 duration-150 hover:text-white"
      >
        <img src={logoImage} draggable={false} width={40} height={40} class="size-10 shrink-0 rounded-[10px]" alt="" />
        <div class="flex h-10 items-end">
          <span class="font-pixy text-3xl leading-6">{translate["header.brand"]()}</span>
        </div>
      </Link>
      <div class="absolute inset-y-0 left-1/2 hidden -translate-x-1/2 items-center gap-8 xl:flex">
        <For each={createMainHeaderLinks()}>
          {/* @ts-expect-error */}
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
      <HeaderDrawer />
    </div>
  );
}
