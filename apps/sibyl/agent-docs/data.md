# Data: PostgreSQL and scripts

## Database

PostgreSQL. Connection from `DATABASE_URL`, or from the standard `PG*` variables
(`PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`) when the password cannot be put into
a URI without escaping. `lib/db/index.ts` keeps one pool per process (`WIKI_DB_POOL_MAX`, 8 by default).

Schema: `lib/db/schema.ts` (drizzle `pgTable` definitions). Migrations are generated into `drizzle/`
and applied by the application on start (`drizzle-orm` migrator, journal table
`public.wiki_migrations`), so a fresh database and a fresh container need no manual step. The
image ships `drizzle/`; `WIKI_MIGRATIONS_DIR` overrides its location.

Queries go through drizzle (`lib/db/index.ts` exposes `database()`, `getDb()` and the schema), so a row
type comes from `typeof wikiPages.$inferSelect` rather than a hand-written interface.

### `wiki_pages`

The primary key is `(server, slug)`: the same slug can exist on several servers, and the default
server (`bisquite`) is the one with short URLs.

| Field | Meaning |
| --- | --- |
| `server` (PK) | server the page belongs to, `bisquite` by default |
| `slug` (PK) | page key, `''` is the overview; a `/`-separated path |
| `title`, `description` | heading and a short description |
| `html` | sanitized HTML (the rendered representation) |
| `markdown` | markdown source, generated from the HTML by the editor and imported by sync/seed |
| `content_hash` | sha256 of title/description/html, copied into translations to detect staleness |
| `version` | optimistic concurrency counter, bumped on every editor save |
| `section` | sidebar group, `null` means no group |
| `position` | order within the list; pages are grouped by `section` first (section order = its first page by position, then the page position), so an interleaved position still groups correctly |
| `source` | `seed` / `sync` / `editor` / `mdx` |
| `updated_at`, `updated_by` | time (`timestamptz`) and author of the last edit |
| `search_vector` | generated `tsvector` over title, description and the tag-stripped HTML (GIN index) |

Markdown is stored next to the HTML: the editor converts the saved HTML with `toMarkdown`,
`sync:wiki` and `db:import` bring their own markdown. The `.md` versions and the llms
endpoints still convert the sanitized HTML on read (`lib/content/html.ts`), so the read path
does not depend on the markdown column.

`wiki_page_revisions` keeps the last 50 editor saves per page (`server`, `slug`, `version`,
title, description, markdown, html, `content_hash`, author, `created_at`), cascading with the
page. `wiki_page_redirects` maps an old `(server, from_slug)` to `to_slug`; the page route
answers 308 instead of 404.

Rows written before `content_hash`/`markdown` existed are backfilled once on the first
database access after a deploy (`lib/db/backfill.ts`). The hash uses the same input as the
translator, so existing translations stay fresh.

`wiki_page_translations` has the same `(server, slug)` pair in its primary key, so a translation
never leaks to another server. It carries `source_hash` (the Russian page hash at translation
time), `translated_at` and a generated `search_vector` (`english` for `locale = 'en'`).
`wiki_section_translations` is keyed by `(server, section, locale)`
as well: two servers can have a group with the same name and different translations.

### `wiki_images`

`id` (`<uuid>.<ext>`), `mime`, `data` (`bytea`). Upload - `POST /api/wiki/upload`,
serving - `GET /api/images/<id>` with a one-year immutable cache.

The prefix keeps the wiki tables apart from the backend's own `wiki` and `wiki_groups` tables in
the shared `general` database.

## Scripts

```bash
pnpm sync:wiki                    # Biomebay backend -> PostgreSQL (bisquite)
pnpm sync:wiki --force            # also overwrite pages edited in the editor
pnpm sync:wiki --server muffin    # write the same backend content into another server
pnpm db:import                    # content/seed.json -> PostgreSQL
pnpm db:import --force            # also overwrite pages edited in the editor
pnpm db:export                    # PostgreSQL -> content/seed.json
pnpm rename:page --from old --to new [--server muffin]  # move a page and keep the old URL
```

- `sync-wiki.mjs` requires `WIKI_API_URL` and `VITE_VOLUME_URL`; it calls
  `/wiki/categories` and `/wiki/category/{slug}`, converts TipTap JSON into HTML and
  writes pages into PostgreSQL for `--server` (`bisquite` by default). The backend routes are not
  server-scoped yet, so only the default server is synced in practice; other servers are filled
  through the editor. Without `--force` it skips pages with `source = 'editor'`, like
  `db-import.mjs`. Images stay in the public bucket: local MinIO URLs and optional
  `WIKI_LEGACY_VOLUME_HOSTS` entries are normalised to `VITE_VOLUME_URL`; skipped nodes are
  reported in `content/wiki-sync-report.json` (not tracked by git). After a run it calls
  `WIKI_REVALIDATE_URL` with `WIKI_REVALIDATE_TOKEN` when both are set, so the app drops its
  page and sidebar caches immediately.
- `db-import.mjs` reads the local `content/seed.json` (ignored by git); if `content/docs/*.mdx` exists next to it (the old
  migration), it uses those. Without `--force` it does not overwrite pages with `source = 'editor'`.
- `db-export.mjs` writes a snapshot of `wiki_pages` into `content/seed.json` (local, not in git). Images from
  `wiki_images` do not go into the snapshot - a full backup is a `pg_dump`.
- `rename-page.mjs` copies the page to the new slug, moves translations and revisions with it,
  records the old slug in `wiki_page_redirects` and revalidates the app cache when the URL and
  token are set. It refuses to overwrite an existing page.
- `drizzle-kit generate` (`pnpm db:generate`) writes a new migration from `lib/db/schema.ts`;
  `drizzle-kit migrate` (`pnpm db:migrate`) applies the pending ones by hand, which the app does
  on start anyway.

## Environment variables

Every server variable is declared once in `lib/env/server.ts` (zod 4) and read through
`getServerEnv()`: the schema is parsed on first use, so a build without secrets passes and a broken
deploy fails with a readable message. Public values live in `lib/env/public.ts` (`publicEnv.siteUrl`), read from
`import.meta.env.VITE_*` at build time and overridable by
runtime `process.env` on the server when set. The server API URL falls back to `publicEnv.apiUrl`
when `WIKI_API_URL` is not provided by the host.

| Variable | Where | Meaning |
| --- | --- | --- |
| `DATABASE_URL` | server, scripts | PostgreSQL connection string |
| `PGHOST` … `PGDATABASE` | server, scripts | the same in separate variables, no URI escaping |
| `WIKI_DB_POOL_MAX` | server | pool size, `8` by default |
| `WIKI_EDITOR_OPEN` | server | `1` opens the editor to everyone (locally, preview); rejected in production |
| `WIKI_AUTH_CHECK_URL` | server | endpoint that answers from the cookie whether editing is allowed |
| `WIKI_API_URL` | server | public api for the server folders in the sidebar; defaults to `VITE_API_URL` |
| `WIKI_REVALIDATE_TOKEN` | server, scripts | bearer token for `POST /api/wiki/revalidate`; the endpoint is disabled without it |
| `WIKI_REVALIDATE_URL` | `sync:wiki` | full URL of the revalidation endpoint, for example `https://wiki.fasberry.fun/api/wiki/revalidate` |
| `VITE_SITE_URL` | build | required base URL for metadata |
| `VITE_LANDING_URL`, `VITE_APP_URL`, `VITE_API_URL`, `VITE_VOLUME_URL`, `VITE_UMAMI_URL` | build | public URLs |
| `WIKI_API_URL` | `sync:wiki` | required content source |
| `PORT` | standalone | server port |

Access logic lives in `lib/auth.ts`, `getAccess()`:
`WIKI_EDITOR_OPEN=1` -> the `{id:'local'}` stub; otherwise both `WIKI_AUTH_CHECK_URL` and the incoming
`cookie` header are required, the request is a `ky` GET with a 5 s timeout and `canEdit` is read from the
response (including nested `data`/`user`). The httpOnly cookie of the `.fasberry.fun` domain is
sent to the wiki too and never leaves the server.

Without permission, `PUT`/`POST` answer 403 and the "Edit" button is not rendered.
