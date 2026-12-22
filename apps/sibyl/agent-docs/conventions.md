# Conventions and pitfalls

## Code

- TypeScript, function components, named exports.
- Imports use the `@/` alias (see `tsconfig.json`).
- Styling is Tailwind v4 + Fumadocs tokens (`bg-fd-card`, `text-fd-muted-foreground`,
  `border-fd-border`, `ring-fd-ring`); classes are joined with `cn` from `lib/utils/cn.ts`.
- Radius scale: `rounded-lg` for mid surfaces, `rounded-md` for small controls, `rounded-sm` for
  tiny ones; no `rounded-full`, `rounded-xl`, `2xl` or `3xl`.
- Comments explain "why", not "what", and follow the style of the surrounding code.
- Keep changes minimal, do not refactor neighbouring code.

## Reatom v3

The repository baseline is in [`atlas/AGENTS.md`](../../../AGENTS.md#react-apps):
no view-layer state, Reatom models own state and logic, components only render,
refs for DOM only. Below are the wiki naming and model conventions.

- Atoms are prefixed with `$`, without the `Atom` suffix; the name is the second argument:
  `atom(x, 'theme')`.
- Actions are attached with `withAssign((_, name) => ({ ... }))`, named `${name}.action`.
- Scope atoms derive from nullable state: `atom((ctx) => (ctx.spy($x) ?? default) === ...)`.
- Async work is `reatomAsync` with `onFulfill` / `onReject`, no `try/catch` in components.
- Subscriptions and derived values live inside `reatomComponent` via `ctx.spy`; `reatomComponent`
  is the default way to connect a component to a model.
- `onConnect($atom, ...)` handles lazy initialisation on the first subscription (that is how the
  theme is read).
- The provider is `shared/components/app/reatom-provider.tsx`: it only creates the context.
  Server props reach the atoms through `*-sync.tsx` components next to it (`ThemeSync`,
  `ServersSync`, `LocaleSync`, `ViewerSync`), never through the provider.

## TanStack Start

- File routes live in `routes/`; `__root.tsx` renders the document, providers and DocsLayout,
  `index.tsx` and `$.tsx` load a wiki page, and the remaining files are server routes
  (`api/$.ts`, `llms*.txt`, `llms.mdx`, `og`, `robots.txt`, `sitemap.xml`).
- All code is isomorphic by default. Server-only reads and writes stay inside
  `createServerFn` handlers (`functions/wiki.ts`) or server route handlers
  (`api.server.ts`); never import database/auth/server env code into route components.
- Route loaders pass the pathname explicitly to server functions. There is no request header
  coupling and no React `cache`; caches live in `lib/cache/store.ts` with tags.
- Page/root head tags come from `lib/seo/metadata.ts` via route `head` functions; do not use
  framework metadata objects.
- Client navigation uses `@tanstack/react-router` (`Link`, `useRouterState`, `router.invalidate()`).
  After saving an article the editor invalidates the router, which re-runs both loaders.
- Saving an article calls `invalidateTags` and `resetSources()`; the UI reloads through router
  invalidation.

## Database

- Drizzle ORM, never raw SQL in application code: `const db = await database()` from `lib/db/index.ts`,
  tables from `lib/db/schema.ts`. Types come from `typeof wikiPages.$inferSelect`.
- The pool and the drizzle instance are cached on `globalThis`, one per process.
- Pages are always read and written together with their server: `getPage(server, slug)`,
  `savePage(server, slug, ...)`. Never query `wiki_pages` by `slug` alone.
- Writes that touch more than one row go through `db.transaction`.
- `lib/db/schema.ts` is the source of truth. After changing it run `pnpm db:generate`, commit the new
  file in `drizzle/`; migrations are applied by the app on start (`public.wiki_migrations`).
- `content/` is local only (`/content/` in `.gitignore`): `seed.json` is an export without
  images; a full backup is `pg_dump`.

## Theme: what not to do

- Animating `mask-size` / `mask-position` on `::view-transition-*` - the mask flickers.
- Relying on `clip-path` or `mask-image` on `::view-transition-*` in Gecko - it does not render,
  Firefox must go through the cover path.
- Appending layers after `commitTheme` in the fallback path - that produces a flash of the old or
  new background.
- Forgetting to remove `--theme-reveal-*` from `:root` after a VT - the next click will start the
  circle from the wrong place.

## Build

Production code: `apps/sibyl` (repo `atlas`). The app runs as a Nitro node-server bundle
(`.output/`) and stores content in PostgreSQL.

```bash
pnpm --filter sibyl type-check
```

`VITE_*` URLs are required build-time variables baked into the bundles; server code
prefers runtime `process.env` overrides when present. Database and auth settings are read at runtime.
`NODE_AUTH_TOKEN` is optional and is mounted as a BuildKit secret for private
packages.

The app lives in the pnpm workspace, so the build context is the repository root;
Vite/Nitro resolve dependencies from the root `pnpm-lock.yaml` and emit `.output/`. The root `biome.json` excludes `apps/sibyl` and there is no local config,
so `pnpm lint` in the app runs Biome over zero files and reports nothing.

Everything host-side - service and container names, ports, routes, rollout and
rollback - is owned by the infrastructure repository (`biomebay/infra`).
Do not run compose or any host command from this checkout.

Notes:
- the schema is applied by the app on the first query, so a new database needs no migration step;
- do not push without an explicit request (`AGENTS.md`).

## Checks

- `pnpm --filter sibyl type-check` - generates Paraglide/icons then runs `tsc --noEmit`.
- `pnpm --filter sibyl test:e2e` - Playwright against a production build; see `e2e/README.md`.
  It needs a throwaway PostgreSQL (`E2E_DATABASE_URL`, the script refuses a URL without `e2e`
  in it) and runs its own mock backend, so the real API and session cookies are never touched.
- Quick check after a rollout: `curl -s -o /dev/null -w '%{http_code}' https://wiki.fasberry.fun/`
- Test the theme animation in Chromium and Firefox separately: the paths differ.
