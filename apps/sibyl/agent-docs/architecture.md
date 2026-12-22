# Architecture

## Stack

- TanStack Start 1.170 (React 19) on Vite 8 and Nitro (`node-server` output in `.output/`).
- Fumadocs: `fumadocs-ui` is aliased to `npm:@fumadocs/base-ui@16.17.9`; the layout is `DocsLayout`
  from `fumadocs-ui/layouts/notebook` (top header, sidebar, table of contents) and the provider is
  `fumadocs-ui/provider/tanstack`.
- Content is not MDX: pages live in PostgreSQL (`wiki_*` tables, Drizzle ORM) and are read on
  every request through server functions.
- Editor: TipTap 3 (`StarterKit` + `Image` + `TableKit`).
- UI state: Reatom v3 (`@reatom/core` 3.10.3, `@reatom/npm-react` 3.10.6).
- Node >= 24; PostgreSQL access through `pg` + Drizzle (`lib/db/index.ts`), HTTP through `ky`.

## Routes

Every page belongs to a server. The default server (`bisquite`) keeps short URLs, the others
live under a prefix.

| Path | What |
| --- | --- |
| `/` | overview of the default server (slug `''`) - `routes/index.tsx` |
| `/<slug>` | article on the default server, the slug may contain `/` - `routes/$.tsx` |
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
| `GET /robots.txt`, `/sitemap.xml` | crawler metadata generated from the database |

API routes are dispatched by one server route, `routes/api/$.ts` -> `handleApi` in
`api.server.ts`; content/OG routes are individual server routes under `routes/`.

`server.ts` wraps the Start handler (`createServerEntry`):
- permanent 308 redirects from the old addresses: `/docs/wiki/*`, `/docs/*`, `/edit/*` and
  `/bisquite/*` -> the unprefixed path;
- `/foo.md` -> rewrite to `/llms.mdx/docs/foo/content.md`;
- a request with `Accept: text/plain` (`isMarkdownPreferred`) -> the same markdown version + `Vary: Accept`;
- sets the `locale` cookie when missing and adds the security headers (`X-Content-Type-Options`,
  `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`) to every response;
- leaves the service prefixes (`/_build`, `/@`, `/api`, `/llms`, `/og`) and static assets alone;
- reports uncaught request errors to `@repo/shared/notify/alerts` when alert env is configured.

Writes (`PUT /api/wiki/pages`, `POST /api/wiki/upload`) check `Origin` / `Sec-Fetch-Site`
(`lib/utils/request.ts`), so a cookie-authenticated edit cannot come from another site.

## How a page is rendered

TanStack Start runs route loaders on the server for SSR and on the client for navigation, so all
server reads go through `createServerFn` in `functions/wiki.ts`.

0. The root route (`routes/__root.tsx`) loader passes `location.pathname` to
   `loadWikiShell`: `getRouteContext(pathname)` (`lib/content/context.ts`) resolves the servers,
   the locale, the current server and the slug; `getServerTheme` and `getViewer` fill the shell;
   `getServerTree` builds the sidebar tree and the Fumadocs loader serializes it
   (`serializePageTree`). The root component deserializes the tree with `deserializePageTree`.
1. Child routes call `loadWikiPage`:
   - `resolveRoute(segments, servers)` -> the server and the slug (`/muffin/armor` is armor on
     muffin, `/armor` is armor on the default server);
   - `getPage(server, slug)` reads PostgreSQL; a missing root of a server renders the empty
     state, anything else returns `not-found` and the route throws `notFound()`;
   - a missing page with a `wiki_page_redirects` row returns a redirect target and the route
     throws `redirect({ statusCode: 308 })`;
   - `getLocalizedPage(server, slug, locale)` swaps in the translation when it is still fresh,
     otherwise the Russian original is used and the page shows a stale-translation warning;
   - `renderPageHtml(page)` -> `withHeadingIds` puts `id` on h2/h3 headings and builds the TOC;
   - `getAccess()` determines whether the viewer may edit;
   - JSON-LD is serialized on the server and returned with the page data.
2. `WikiPageView` (`shared/components/wiki/wiki-page-view.tsx`) renders `DocsPage` and
   `WikiPage`: ready HTML is rendered via `dangerouslySetInnerHTML` (read mode) or TipTap (edit
   mode). Saving calls `router.invalidate()`, which re-runs the root and page loaders.
3. Head tags: `rootHead(locale)` and `pageHead(meta)` (`lib/seo/metadata.ts`) are returned from
   route `head` functions; icons, manifest, OpenGraph, Twitter and canonical/JSON-LD are preserved.

`routes/__root.tsx`:
- renders the `theme` class on `<html>` from the `theme` cookie, so there is no flash and no
  script before paint; the same value seeds `$theme` through `ThemeSync`;
- `RootProvider theme={{ enabled: false }}` (TanStack adapter) disables the Fumadocs theme;
- `getServers()` (`lib/content/servers.ts`) reads the public `/servers-with-map` endpoint and
  caches it for five minutes; a failed call falls back to `bisquite`;
- `DocsLayout tree={tree}` with `nav.mode: 'top'` and a custom sidebar; `slots.sidebar.root` is
  `shared/ui/wiki-sidebar.tsx`, which keeps the Fumadocs sidebar on desktop and renders a shared
  bottom sheet on mobile. Header keeps language, theme and profile controls; mobile controls are
  repeated in the sheet footer;
- `Footer` receives the server-resolved locale instead of reading a request.

## Servers

`wiki_pages.server` is part of the primary key, so the same slug can exist on several servers.
Sections are wiki-wide by default: "С чего начать" and "Аккаунт" are shown once, taken from the
default server. Only the sections listed in `SERVER_SECTIONS` (`lib/content/sections.ts`,
currently "Аспекты игры") are grouped by server: the section always gets one folder per server
that has such pages, the current one open. The overview page is moved into the first wiki-wide
section ("С чего начать"), so it is not a separate root item.

## Sidebar tree

`lib/content/source.ts` builds a fumadocs `dynamicLoader` source over the database, one loader
per server (cached in a module map): every `wiki_pages` row of that server becomes a virtual page
(`armor.mdx`, the root page is `index.mdx`) and a single root `meta.json` carries the group
separators (`---Аспекты игры---`). Non-default servers get the `/<server>` prefix on tree URLs.
`loader.pageTree` replaces the hand-built tree; icons are resolved by a string key - the slug for
pages, `section:<name>` for separators (`lib/content/source.ts` `icon`). The file list is cached
across requests (`lib/cache/store.ts`, tags `sibyl:pages`/`sibyl:tree`); the loader's own
one-second memory cache only smooths repeated reads inside one render.

`getPageTree` then turns every separator into a collapsible group and moves the pages before the
first one into it when that section is wiki-wide, so "С чего начать" owns the root page.
`getServerTree` merges server-scoped sections across servers and leaves the wiki-wide ones once.
The sidebar draws a guide line per nesting level and a tick on every row (`wiki-tree-content` /
`wiki-tree-item` in `global.css`).

`llms.txt` and `llms-full.txt` are generated by `llms()` from the same source; `server.ts`
uses `isMarkdownPreferred` and `rewritePath` from `fumadocs-core/negotiation`.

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

The layout stays dynamic (theme and session come from cookies), but expensive reads are cached
across requests in `lib/cache/store.ts` (`cached` + `invalidateTags`, tags in
`lib/cache/tags.ts`):

| Data | Tag | TTL |
| --- | --- | --- |
| server list (`getServers`) | `sibyl:servers` | 5 min |
| page rows, translations (`getPage`, `getLocalizedPage`, lists) | `sibyl:pages` | 1 h |
| fumadocs file list, page tree and localized sidebar names | `sibyl:tree` | 1 h |

The store keeps values in memory (no JSON round-trip), deduplicates in-flight loads and removes
entries by tag; `revivePage` still accepts ISO strings defensively at the cache boundary.

The editor's `PUT` handler calls `invalidateTags([pages, tree])` and `resetSources()` after a
save. Sync scripts write to PostgreSQL outside the app, so they call `POST /api/wiki/revalidate`
with a bearer token (`WIKI_REVALIDATE_TOKEN`) after a run; `WIKI_REVALIDATE_URL` and the same
token enable that call in `sync-wiki.mjs`. Without them caches expire by TTL.

Saves are guarded by `wiki_pages.version` (optimistic concurrency, 409 on a stale editor) and
write a `wiki_page_revisions` snapshot; the editor's history dialog lists the last 50 and can
load one back into the draft. Renames move translations and revisions, record an old-slug
redirect and revalidate the cache (`scripts/rename-page.mjs`).

The in-memory cache is per process; with more than one replica an edit only invalidates the
replica that handled it and other replicas converge at TTL (or need a shared cache store later).

## Search

`GET /api/search` is PostgreSQL full-text search, not a scan: `wiki_pages` and
`wiki_page_translations` have generated `search_vector` columns (Russian for the source,
`english` or `russian` per translation row) with GIN indexes. The route ranks with `ts_rank`
and asks `websearch_to_tsquery` in the reading locale; English results come from translations
whose `source_hash` still matches `wiki_pages.content_hash`, so a stale translation is neither
shown on the page nor found by search.
