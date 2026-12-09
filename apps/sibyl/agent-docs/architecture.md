# Architecture

## Stack

- Next.js 16.5.1 (App Router, `output: 'standalone'`), React 19.
- Fumadocs: `fumadocs-ui` is aliased to `npm:@fumadocs/base-ui@16.17.9`; the layout is `DocsLayout`
  from `fumadocs-ui/layouts/notebook` (top header, sidebar, table of contents).
- Content is not MDX: pages live in PostgreSQL (`wiki_*` tables, Drizzle ORM) and are read on
  every request.
- Editor: TipTap 3 (`StarterKit` + `Image` + `TableKit`).
- UI state: Reatom v3 (`@reatom/core` 3.10.3, `@reatom/npm-react` 3.10.6).
- Node >= 22; PostgreSQL access through `pg` + Drizzle (`lib/db/index.ts`), HTTP through `ky`.

## Routes

Every page belongs to a server. The default server (`bisquite`) keeps short URLs, the others
live under a prefix.

| Path | What |
| --- | --- |
| `/` | overview of the default server (slug `''`) |
| `/<slug>` | article on the default server, the slug may contain `/` - `app/[[...slug]]/page.tsx` |
| `/<server>` / `/<server>/<slug>` | the same for another server, for example `/muffin/armor` |
| `PUT /api/wiki/pages/<slug>?server=` | save an article, requires an editor, checks `version` |
| `GET /api/wiki/history/<slug>?server=` | editor-only revision list, `?revision=` returns one snapshot |
| `POST /api/wiki/upload` | upload an image (png/jpeg/webp/gif, up to 8 MB) |
| `POST /api/wiki/revalidate` | drop the page/tree/server caches, bearer token from `WIKI_REVALIDATE_TOKEN` |
| `GET /api/images/<id>` | image from the database, `immutable` cache |
| `GET /api/health` | liveness for the container healthcheck, no database or api calls |
| `GET /api/ready` | readiness: a `select 1` with a short timeout, for monitoring |
| `GET /api/search?query=` | search in the current locale, returns the Fumadocs shape (`{id,url,type,content}`) |
| `GET /llms.txt`, `/llms-full.txt` | indexes for LLMs |
| `GET /llms.mdx/docs/<slug>/content.md` | markdown version of a page |
| `GET /og/docs/<slug>/image.png` | OG image for a page |

`next.config.mjs` keeps permanent redirects from the old addresses: `/docs/wiki/*`, `/docs/*`,
`/edit/*` -> the root.

`proxy.ts` (middleware):
- `/bisquite/...` -> the same path without the prefix (308);
- `/foo.md` -> rewrite to `/llms.mdx/docs/foo/content.md`;
- a request with `Accept: text/plain` (`isMarkdownPreferred`) -> the same markdown version + `Vary: Accept`;
- passes the pathname to server components as `x-wiki-path` (root layouts get no route params);
- leaves the service prefixes `/_next`, `/api`, `/llms`, `/og` alone;
- `config.matcher` keeps static assets (`_next/static`, `_next/image`, `/sprites`, images and
  fonts) out of the proxy.

Writes (`PUT /api/wiki/pages`, `POST /api/wiki/upload`) check `Origin` / `Sec-Fetch-Site`
(`lib/utils/request.ts`), so a cookie-authenticated edit cannot come from another site.
`next.config.mjs` sets `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` and
`Permissions-Policy` for every response.

## How a page is rendered

`app/[[...slug]]/page.tsx`:
0. `getRouteContext()` (`lib/content/context.ts`, React `cache`) resolves the servers, the
   locale, the current server and the slug once per request; the layout, the page and
   `generateMetadata` share the same result and the same `getPage` / `getServers` calls.
1. `resolveRoute(segments, servers)` -> the server and the slug (`/muffin/armor` is armor on
   muffin, `/armor` is armor on the default server); `getPage(server, slug)` reads PostgreSQL,
   otherwise a root of a server without pages renders the empty state and anything else is
   `notFound()`; `getLocalizedPage(server, slug, locale)` swaps in the translation when it is
   still fresh, otherwise the Russian original is used and the page shows a stale-translation
   warning. A missing page with a `wiki_page_redirects` row answers 308 to the new slug.
2. `renderPageHtml(page)` -> `withHeadingIds` puts `id` on h2/h3 headings and builds the TOC.
3. `getViewer()` - the signed-in user (session cookie, forwarded to the backend) becomes the
   skin-head badge in the header; its menu carries the "Editor" chip when editing is allowed,
   and the article gets an "Edit" button.
4. `<WikiPage ... />` - a client component that receives ready HTML and renders it via
   `dangerouslySetInnerHTML` (read mode) or TipTap (edit mode).

`app/layout.tsx`:
- `export const dynamic = 'force-dynamic'` - the sidebar and permissions depend on the database
  and on a cookie;
- the theme class is rendered on `<html>` by the server from the `theme` cookie, so there is
  no flash and no script before paint; the same value seeds `$theme` through `ThemeSync`,
  so the first client render matches the SSR markup;
- `RootProvider theme={{ enabled: false }}` - a custom theme instead of the Fumadocs one;
- `getServers()` (`lib/content/servers.ts`) reads the public `/servers-with-map` endpoint and
  caches it for five minutes; a failed call falls back to `bisquite`, so the wiki does not
  depend on the api being up;
- the pathname from `x-wiki-path` selects the current server (`getRouteContext`),
  `getServerTree(servers, server)` builds one sidebar with a folder per server;
- `DocsLayout tree={...}` with `nav.mode: 'top'` and a custom `Separator`; `slots.sidebar.root`
  is `shared/ui/wiki-sidebar.tsx`, which keeps the fumadocs sidebar on desktop and renders a
  shared bottom sheet on mobile. The header keeps the language, theme and profile controls,
  mobile controls are repeated in the sheet footer.

## Servers

`wiki_pages.server` is part of the primary key, so the same slug can exist on several servers.
Sections are wiki-wide by default: "С чего начать" and "Аккаунт" are shown once, taken from the
default server. Only the sections listed in `SERVER_SECTIONS` (`lib/content/sections.ts`,
currently "Аспекты игры") are grouped by server: when more than one server has such pages, the
section gets one folder per server, the current one open. The overview page is moved into the
first wiki-wide section ("С чего начать"), so it is not a separate root item.

## Sidebar tree

`lib/content/source.ts` builds a fumadocs `dynamicLoader` source over the database, one loader
per server (cached in a module map): every `wiki_pages` row of that server becomes a virtual page
(`armor.mdx`, the root page is `index.mdx`) and a single root `meta.json` carries the group
separators (`---Аспекты игры---`). Non-default servers get the `/<server>` prefix on tree URLs. `loader.pageTree` replaces
the hand-built tree; icons are resolved by a string key - the slug for pages, `section:<name>`
for separators (`lib/content/source.ts` `icon`). The file list is cached across requests
(`unstable_cache`, tag `wiki:tree`); the loader's own one-second memory cache only smooths
repeated reads inside one render.

`getPageTree` then turns every separator into a collapsible group and moves the pages before the
first one into it when that section is wiki-wide, so "С чего начать" owns the root page.
`getServerTree` merges server-scoped sections across servers and leaves the wiki-wide ones once.
The sidebar draws a guide line per nesting level and a tick on every row (`wiki-tree-content` /
`wiki-tree-item` in `app/global.css`).

`llms.txt` and `llms-full.txt` are generated by `llms()` from the same source; `proxy.ts` uses
`isMarkdownPreferred` and `rewritePath` from `fumadocs-core/negotiation`.

## Data flow

```
Biomebay backend --pnpm sync:wiki [--server]--> PostgreSQL --> getPageTree(server) --> sidebar
content/seed.json --pnpm db:import--> PostgreSQL --> getPage(server, slug) --> page
editor --PUT /api/wiki/pages/<slug>?server=--> wiki_pages --> page
```

`content/` is local only and ignored by git; `seed.json` is an exported snapshot of the pages
without the images uploaded through the editor.
Migrations live in `drizzle/` and are applied on start, so a deploy never needs a manual
migration step. A PostgreSQL advisory lock (`wiki_migrations`) keeps two replicas from
migrating at the same time.

## Caching

The layout stays dynamic (theme and session come from cookies), but the expensive reads are
cached across requests with `unstable_cache` (`lib/cache/tags.ts`):

| Data | Tag | TTL |
| --- | --- | --- |
| server list (`getServers`) | `wiki:servers` | 5 min |
| page rows, translations (`getPage`, `getLocalizedPage`, lists) | `wiki:pages` | 1 h |
| fumadocs file list and localized sidebar names | `wiki:tree` | 1 h |

`unstable_cache` stores JSON, so `updatedAt` comes back as a string: `revivePage` in
`lib/content/pages.ts` turns it back into a `Date` at the cache boundary.

The editor's `PUT` route calls `revalidateTag(..., { expire: 0 })` after a save. Sync scripts
write to PostgreSQL outside Next, so they call `POST /api/wiki/revalidate` with a bearer
token (`WIKI_REVALIDATE_TOKEN`) after a run; `WIKI_REVALIDATE_URL` and the same token enable
that call in `sync-wiki.mjs`. Without them the caches expire by TTL.

Saves are guarded by `wiki_pages.version` (optimistic concurrency, 409 on a stale editor) and
write a `wiki_page_revisions` snapshot; the editor's history dialog lists the last 50 and can
load one back into the draft. Renames move translations and revisions, record an old-slug
redirect and revalidate the cache (`scripts/rename-page.mjs`).

`unstable_cache` was chosen over `use cache` + Cache Components: the root layout reads cookies
on every request, so the route cannot be prerendered as a static shell. Invalidation is local
to one Next process; with more than one replica the app needs a shared cache handler.

## Search

`GET /api/search` is PostgreSQL full-text search, not a scan: `wiki_pages` and
`wiki_page_translations` have generated `search_vector` columns (Russian for the source,
`english` or `russian` per translation row) with GIN indexes. The route ranks with `ts_rank`
and asks `websearch_to_tsquery` in the reading locale; English results come from translations
whose `source_hash` still matches `wiki_pages.content_hash`, so a stale translation is neither
shown on the page nor found by search.
