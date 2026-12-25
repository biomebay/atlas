import type { Ctx } from "@reatom/framework";
import { For, Show } from "solid-js";
import { navigate } from "vike/client/router";
import { Link } from "@/shared/components/link";
import { env } from "@/shared/env";
import { reatomComponent } from "@/shared/lib/reatom";
import { useAtomAccessor } from "@/shared/lib/utils";
import { resolveVersionHref } from "@/shared/lib/site-version";
import { translate } from "@/shared/locales/helpers";
import { pageState } from "@/shared/models/page.model";
import {
  ChestGuiWindow,
  chestGuiBackButtonClass,
  chestGuiButtonClass,
  chestGuiSlotClass,
} from "@/shared/ui/chest-gui";
import { Icon } from "@/shared/ui/icon";
import { Typography } from "@/shared/ui/typography";
import { getLocale, setLocale, type Locale } from "@/paraglide/runtime";
import { SettingsList } from "../settings/list";
import {
  closeHeaderMenu,
  createMainHeaderLinks,
  finishCloseHeaderMenu,
  headerIcons,
  headerMenuState,
  openInventorySettings,
  setInventoryCategory,
  setInventoryView,
  isHeaderCategory,
  type HeaderNavCategory,
  type HeaderNavLink,
} from "./header.model";

const LANGUAGES = ["ru", "en"] as const;
const SLOT_ICON_CLASS = "size-8 object-contain [image-rendering:pixelated]";
const BAR_ICON_CLASS = "size-5 object-contain [image-rendering:pixelated]";

const handleMenuLink = (
  ctx: Ctx,
  event: MouseEvent,
  rawHref: string,
  pathname: string,
) => {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }

  const href = resolveVersionHref(pathname, rawHref);
  if (!href.startsWith("/") || href.startsWith("//")) {
    closeHeaderMenu(ctx);
    return;
  }

  event.preventDefault();
  closeHeaderMenu(ctx);
  if (href !== pathname) void navigate(href);
};

const changeLocale = (ctx: Ctx, locale: Locale) => {
  setLocale(locale);
  closeHeaderMenu(ctx);
};

const isActiveHref = (pathname: string, href: string) =>
  resolveVersionHref(pathname, href) === pathname;

const hasActiveChild = (pathname: string, item: HeaderNavCategory) =>
  item.childs.some((child) => isActiveHref(pathname, child.href));

const ExperienceCircle = (props: { class?: string }) => (
  <span class={props.class}>
    <img
      src={headerIcons.play}
      loading="lazy"
      width={16}
      height={16}
      alt=""
      draggable={false}
      class="size-4 [image-rendering:pixelated]"
    />
  </span>
);

const LanguageToggle = reatomComponent(({ ctx }) => (
  <For each={LANGUAGES}>
    {(code) => (
      <button
        type="button"
        aria-pressed={getLocale() === code}
        onClick={() => changeLocale(ctx, code)}
        class={`raised-slot-button cursor-pointer px-2 py-1 text-[11px] uppercase leading-none outline-none
          focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black
          ${getLocale() === code ? "raised-slot-active font-semibold text-neutral-950" : "text-neutral-700"}`}
      >
        {code}
      </button>
    )}
  </For>
), "LanguageToggle");

const MenuBackButton = (props: { onClick: () => void }) => (
  <button
    type="button"
    aria-label={translate["header.back"]()}
    onClick={props.onClick}
    class={chestGuiBackButtonClass}
  >
    <Icon name="sprite:arrow-left" class="size-3" />
    <span>{translate["header.back"]()}</span>
  </button>
);

const MenuHeader = (props: {
  title: string;
  hint: string;
  onBack?: () => void;
}) => (
  <div class="flex items-center gap-2">
    {props.onBack ? <MenuBackButton onClick={props.onBack} /> : null}
    <div class="flex min-w-0 flex-1 flex-col gap-1">
      <Typography
        class={`text-base leading-none text-[#383838] ${props.onBack ? "truncate" : ""}`}
      >
        {props.title}
      </Typography>
      <Typography class="text-[10px] leading-none text-[#5a5a5a]">
        {props.hint}
      </Typography>
    </div>
  </div>
);

const SlotContent = (props: {
  icon: string;
  label: string;
  active?: boolean;
  arrow?: boolean;
}) => (
  <>
    <img
      src={props.icon}
      width={32}
      height={32}
      alt=""
      draggable={false}
      class={SLOT_ICON_CLASS}
    />
    <Typography class="text-[13px] leading-4 text-neutral-900">
      {props.label}
    </Typography>
    <Show when={props.active}>
      <ExperienceCircle class="absolute right-1.5 top-1.5" />
    </Show>
    <Show when={props.arrow}>
      <Icon
        name="sprite:arrow-right"
        class="absolute bottom-1.5 right-1.5 size-3 opacity-50 transition-opacity group-hover:opacity-80"
      />
    </Show>
  </>
);

const MenuLinkSlot = reatomComponent<{ item: HeaderNavLink }>(
  ({ ctx, item }) => {
    const urlParsed = useAtomAccessor(pageState.urlParsed);
    const pathname = () => urlParsed()?.pathname ?? "/";

    return (
      <Link
        href={item.href}
        onClick={(event) => handleMenuLink(ctx, event, item.href, pathname())}
        class={chestGuiSlotClass}
      >
        <SlotContent
          icon={headerIcons[item.icon]}
          label={item.name}
          active={isActiveHref(pathname(), item.href)}
        />
      </Link>
    );
  },
  "MenuLinkSlot",
);

const MenuCategorySlot = reatomComponent<{ item: HeaderNavCategory }>(
  ({ ctx, item }) => {
    const urlParsed = useAtomAccessor(pageState.urlParsed);
    const pathname = () => urlParsed()?.pathname ?? "/";

    return (
      <button
        type="button"
        aria-label={`${item.name}: ${translate["header.open-section"]()}`}
        title={translate["header.open-section"]()}
        onClick={() => setInventoryCategory(ctx, item.id)}
        class={chestGuiSlotClass}
      >
        <SlotContent
          icon={headerIcons[item.icon]}
          label={item.name}
          active={hasActiveChild(pathname(), item)}
          arrow
        />
      </button>
    );
  },
  "MenuCategorySlot",
);

const InventoryCategoryView = reatomComponent<{
  parent: HeaderNavCategory;
}>(
  ({ ctx, parent }) => (
    <>
      <MenuHeader
        title={parent.name}
        hint={translate["header.submenu-hint"]()}
        onBack={() => setInventoryCategory(ctx, null)}
      />
      <div class="mt-2 grid grid-cols-2 gap-0">
        <For each={parent.childs}>
          {(child) => <MenuLinkSlot item={child} />}
        </For>
      </div>
    </>
  ),
  "InventoryCategoryView",
);

const InventorySettingsView = reatomComponent(({ ctx }) => (
  <>
    <MenuHeader
      title={translate["settings.title"]()}
      hint={translate["settings.hint"]()}
      onBack={() => setInventoryView(ctx, "menu")}
    />
    <div class="mt-2">
      <SettingsList />
    </div>
  </>
), "InventorySettingsView");

const InventoryFooter = reatomComponent(({ ctx }) => {
  const urlParsed = useAtomAccessor(pageState.urlParsed);
  const pathname = () => urlParsed()?.pathname ?? "/";

  return (
    <div class="mt-2">
      <div class="flex items-center justify-between gap-2">
        <Typography class="text-xs text-[#4a4a4a]">
          {translate["languages.title"]()}
        </Typography>
        <div class="flex items-center gap-1">
          <LanguageToggle />
        </div>
      </div>
      <div class="mt-2 grid grid-cols-2 gap-2">
        <Link
          href={env.VITE_APP_URL}
          onClick={(event) =>
            handleMenuLink(ctx, event, env.VITE_APP_URL, pathname())
          }
          class={chestGuiButtonClass}
        >
          <img
            src={headerIcons.account}
            width={20}
            height={20}
            alt=""
            draggable={false}
            class={BAR_ICON_CLASS}
          />
          <span>{translate["header.links.account"]()}</span>
        </Link>
        <button
          type="button"
          onClick={() => openInventorySettings(ctx)}
          class={chestGuiButtonClass}
        >
          <img
            src={headerIcons.settings}
            width={20}
            height={20}
            alt=""
            draggable={false}
            loading="lazy"
            class={BAR_ICON_CLASS}
          />
          <span>{translate["settings.title"]()}</span>
        </button>
      </div>
    </div>
  );
}, "InventoryFooter");

export const HeaderInventoryMenu = reatomComponent(({ ctx }) => {
  const category = useAtomAccessor(headerMenuState.inventoryCategory);
  const view = useAtomAccessor(headerMenuState.inventoryView);
  const isClosing = useAtomAccessor(headerMenuState.isClosing);
  const links = createMainHeaderLinks();

  const activeCategory = () => view() === "menu" && category()
    ? links.find(
      (item): item is HeaderNavCategory =>
        isHeaderCategory(item) && item.id === category(),
    ) ?? null
    : null;

  const isSettings = () => view() === "settings";

  return (
    <div
      id="header-menu"
      role="dialog"
      aria-modal="true"
      aria-label={translate["header.menu"]()}
      class="chest-menu-backdrop fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-black/65"
      classList={{ "is-closing": isClosing() }}
      onAnimationEnd={(event) => {
        if (isClosing() && event.target === event.currentTarget) {
          finishCloseHeaderMenu(ctx);
        }
      }}
    >
      <div
        class="flex min-h-full flex-col items-center justify-center p-2 pt-18"
        onClick={(event) => {
          if (event.target === event.currentTarget) closeHeaderMenu(ctx);
        }}
      >
        <ChestGuiWindow>
          <Show
            when={isSettings()}
            fallback={
              <>
                <Show
                  when={activeCategory()}
                  fallback={
                    <>
                      <MenuHeader
                        title={translate["header.menu"]()}
                        hint={translate["header.menu-hint"]()}
                      />
                      <div class="mt-2 grid grid-cols-2 gap-0">
                        <For each={links}>
                          {(item) =>
                            isHeaderCategory(item) ? (
                              <MenuCategorySlot item={item} />
                            ) : (
                              <MenuLinkSlot item={item} />
                            )
                          }
                        </For>
                      </div>
                    </>
                  }
                >
                  {(parent) => <InventoryCategoryView parent={parent()} />}
                </Show>
                <InventoryFooter />
              </>
            }
          >
            <InventorySettingsView />
          </Show>
        </ChestGuiWindow>
        <Typography class="mt-2 text-center text-[11px] leading-4 text-neutral-300 [text-shadow:1px_1px_0_#000]">
          {translate["header.close-hint"]()}
        </Typography>
      </div>
    </div>
  );
}, "HeaderInventoryMenu");
