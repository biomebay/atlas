# Routing, guards and auth

## Route tree

Routes are Vike file routes under `pages/`:

- public pages at `pages/*` (news, store, map, player, ratings, ...);
- the admin panel at `pages/private/*`;
- dynamic segments as `@id`, `@nickname`;
- fallback/error pages `_error`, `not-exist`, `banned`, `not-available`.

A private route provides:

1. `+Page.tsx` - the route shell: header, wrapper and page model; heavy feature
   components stay in `shared/components/**`, light ones may be inline.
2. `+title.ts` - `export default wrapTitle("Title")`.
3. `+guard.ts` - `guardPanelPage(pageCtx, "/private/...")` when the page has its
   own permission.

The inherited `pages/private/+guard.ts` checks `config.panel.read`.
`/private/profile` has no own guard and inherits it.

## Private guard

Use the shared helper; do not repeat permission arrays:

```ts
import { type PageContextServer } from "vike/types";
import { guardPanelPage } from "@/shared/components/app/private/shared/models/panel-guard";

export function guard(pageCtx: PageContextServer) {
  guardPanelPage(pageCtx, "/private/analytics");
}
```

Rules:

- Guards are server-side; they run before the page renders.
- The helper reads `currentUser` and `panelManifest` from the SSR snapshot.
- It redirects to `/` without panel access, to `/private/` when the path
  permission is missing, and fails closed when the manifest has no entry.
- Add the path and its any-of permissions to `guards` in the aether panel
  manifest; do not hardcode them in the route.
- Client-side checks use `PERMISSION` from
  `@repo/shared/types/gen/api/permissions`.
- The guard is UX only: the API re-checks the permission and is the real
  boundary.

## Sidebar

The sidebar, page tabs and action sections are built from the server panel
manifest (`aether/apps/thunderbird/src/modules/private/panel-manifest.ts`):

- `groups[].links` - sidebar entries and their permissions;
- `tabs` - page tabs and their permissions;
- `sections` - form sections with `path` and `actionKey`;
- `guards` - page path to any-of permissions, derived from the links.

Add the link to the matching group:

```ts
{ titleKey: "panel.store", path: "/private/store", permissions: ["store.item.read"], iconKey: "building-store" }
```

Use the same permission as the guard. Links without a permission are hidden, and
a category with no visible links is not rendered.

The profile and permission list live on `/private/profile`; the user card at the
top of the sidebar links there instead of opening a dialog.

## Auth state

- `currentUserState` is loaded on the server by `/me` and serialized with
  `withSsr("currentUser")`.
- `getDataFromSnapshot("currentUser", pageCtx.snapshot)` in guards/data.
- Banned users are redirected to `/banned` by `CURRENT_USER_CALLBACK_MAP`; do
  not duplicate this logic in pages.
- Login/registration pages are public; mutations go through the auth model.

## Titles and metadata

- `+title.ts` uses `wrapTitle("...")`; the app suffix comes from the helper.
- `+data.ts` sets page metadata (title, description, image) through
  `vike-react/useConfig`; server-only data goes here.
- Do not set `document.title` manually in components.

## Error and fallback pages

- `_error` is the global error boundary.
- `not-exist` and `not-available` handle 404/503-like states.
- Do not render a private page shell for an unauthorized user; guard first.

## Navigation

- Use the shared `Link`/`Button` primitives, not raw `<a>` for internal routes.
- Keep URL/search state in the page model (`pageState.urlParsed`) or Reatom URL
  atoms; do not parse `window.location` in components.
- The config panel keeps the open section and mode in local atoms
  (`private/shared/models/actions.model.ts`). `actions.open`/`actions.goBack` update the
  atoms and mirror them into the address bar through `@reatom/url` (`urlAtom`),
  never through the Vike router. `popstate` restores the atoms, so deep links and
  the browser back button keep working without a page reload.
- The store panel follows the same rule: `storeState.openCreate`/`openEdit`/
  `close` update local state and the URL mirror; do not call `navigate` for
  create/edit modes.
- Preserve filters/pagination in the query string when the page supports it.

## Panel pages and tabs

The private panel is grouped into pages with `?tab=` deep links:

| Page | Tabs |
| --- | --- |
| `/private` | `general`, `socials`, `roles`, `dictionaries`, `servers` |
| `/private/content` | `news`, `banner`, `event`, `lands`, `task`, `rules`, `faq` |
| `/private/analytics` | `players`, `builds` |
| `/private/economy` | `player`, `rates`, `reconciliation` |
| `/private/legal` | `orders`, `player`, `offers`, `providers` |
| `/private/users`, `/private/moderation`, `/private/anticheat`, `/private/store`, `/private/releases`, `/private/resourcepack`, `/private/api-keys` | single section |

- Tabs stay visible without a permission: the control is disabled, the click is
  ignored and the direct URL is normalized to the first allowed tab by the page.
  Sidebar links are hidden instead, and a category with no visible links is not
  rendered.
- Page guards still reject a direct visit when no tab permission matches.
- Legacy `?parent=` links on `/private` redirect to the matching page and tab.
  Metrics, servers and socials are tabs only and have no separate URLs.
