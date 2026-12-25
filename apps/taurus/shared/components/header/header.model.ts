import { action, atom, withAssign } from "@reatom/framework";
import { env } from "@/shared/env";
import { getStaticObject } from "@/shared/lib/helpers";
import { translate } from "../../locales/helpers";

const APP_URL = env.VITE_APP_URL;
const API_URL = env.VITE_API_URL.replace(/\/+$/, "");

export const logoImage = "/web-app-manifest-192x192.png";

export type HeaderIcon =
  | "account"
  | "community"
  | "discord"
  | "gallery"
  | "map"
  | "play"
  | "rules"
  | "servers"
  | "settings"
  | "support"
  | "telegram"
  | "wiki"
  | "world";

export const headerIcons = {
  account: getStaticObject("minecraft", "items/adventure_icon.png"),
  community: getStaticObject("minecraft", "icons/book_big.webp"),
  discord: getStaticObject("minecraft", "items/adventure_icon.png"),
  gallery: getStaticObject("minecraft", "items/enderman_boosts.png"),
  map: getStaticObject("minecraft", "items/compass.webp"),
  play: getStaticObject("minecraft", "icons/experience_big.webp"),
  rules: getStaticObject("minecraft", "icons/book_big.webp"),
  servers: getStaticObject("minecraft", "icons/chest_closed.webp"),
  settings: getStaticObject("minecraft", "items/compass.webp"),
  support: getStaticObject("minecraft", "icons/bell.webp"),
  telegram: getStaticObject("minecraft", "items/adventure_icon.png"),
  wiki: getStaticObject("minecraft", "icons/book_big.webp"),
  world: getStaticObject("minecraft", "items/seeking_wolf.png"),
} satisfies Record<HeaderIcon, string>;

export type HeaderNavLink = {
  name: string;
  href: string;
  icon: HeaderIcon;
};

export type HeaderCategoryId = "community" | "world";

export type HeaderNavCategory = {
  id: HeaderCategoryId;
  name: string;
  icon: HeaderIcon;
  childs: HeaderNavLink[];
};

export type MainHeaderLink = HeaderNavLink | HeaderNavCategory;

export const isHeaderCategory = (
  item: MainHeaderLink,
): item is HeaderNavCategory => "childs" in item;

export const createMainHeaderLinks = (): MainHeaderLink[] => [
  { name: translate["header.links.play"](), href: "/start", icon: "play" },
  { name: translate["header.links.servers"](), href: "/servers", icon: "servers" },
  {
    id: "world",
    name: translate["header.links.world"](),
    icon: "world",
    childs: [
      { name: translate["header.links.map"](), href: `${APP_URL}/map`, icon: "map" },
      { name: translate["header.links.wiki"](), href: env.VITE_WIKI_URL, icon: "wiki" },
      { name: translate["header.links.gallery"](), href: "/gallery", icon: "gallery" },
    ],
  },
  {
    id: "community",
    name: translate["header.links.community"](),
    icon: "community",
    childs: [
      { name: translate["header.links.support"](), href: "/support", icon: "support" },
      { name: translate["header.links.rules"](), href: "/rules", icon: "rules" },
      { name: translate["header.links.discord"](), href: `${API_URL}/misc/discord`, icon: "discord" },
      { name: translate["header.links.telegram"](), href: `${API_URL}/misc/telegram`, icon: "telegram" },
    ],
  },
];

export type HeaderMenuInventoryView = "menu" | "settings";

export const headerMenuState = atom(null, "headerMenuState").pipe(
  withAssign((_, name) => ({
    isOpen: atom(false, `${name}.isOpen`),
    isClosing: atom(false, `${name}.isClosing`),
    inventoryCategory: atom<HeaderCategoryId | null>(null, `${name}.inventoryCategory`),
    inventoryView: atom<HeaderMenuInventoryView>("menu", `${name}.inventoryView`),
  })),
);

export const setInventoryCategory = action(
  (ctx, category: HeaderCategoryId | null) => {
    headerMenuState.inventoryCategory(ctx, category);
    headerMenuState.inventoryView(ctx, "menu");
  },
  "setInventoryCategory",
);

export const setInventoryView = action(
  (ctx, view: HeaderMenuInventoryView) => {
    headerMenuState.inventoryView(ctx, view);
  },
  "setInventoryView",
);

export const openInventorySettings = action((ctx) => {
  headerMenuState.inventoryCategory(ctx, null);
  headerMenuState.inventoryView(ctx, "settings");
}, "openInventorySettings");

export const finishCloseHeaderMenu = action((ctx) => {
  headerMenuState.isOpen(ctx, false);
  headerMenuState.isClosing(ctx, false);
  headerMenuState.inventoryCategory(ctx, null);
  headerMenuState.inventoryView(ctx, "menu");
}, "finishCloseHeaderMenu");

export const openHeaderMenu = action((ctx) => {
  headerMenuState.isClosing(ctx, false);
  headerMenuState.inventoryCategory(ctx, null);
  headerMenuState.inventoryView(ctx, "menu");
  headerMenuState.isOpen(ctx, true);
}, "openHeaderMenu");

export const closeHeaderMenu = action((ctx) => {
  if (!ctx.get(headerMenuState.isOpen) || ctx.get(headerMenuState.isClosing)) return;

  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  if (reduceMotion) {
    finishCloseHeaderMenu(ctx);
    return;
  }

  headerMenuState.isClosing(ctx, true);
}, "closeHeaderMenu");
