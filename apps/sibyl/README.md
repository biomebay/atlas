## Stack

TanStack Start (Vite + Nitro), React 19, Fumadocs UI, Drizzle ORM over PostgreSQL, TipTap,
Reatom for state, `ky` for HTTP. Node 24 or newer.

## Running

```bash
pnpm install
export DATABASE_URL=postgres://user:pass@host:5432/general
pnpm sync:wiki   # or pnpm db:import for a local snapshot
pnpm dev         # http://localhost:3000
pnpm build && pnpm start # production build (.output)
```

Migrations from `drizzle/` run on start, so an empty database needs no setup.
Content commands and storage are in [`agent-docs/data.md`](./agent-docs/data.md).

## Deploy

The image is built on push to `main`.
The `VITE_*` URLs are passed as build args and baked into the Vite bundles (see `.env.example`); database and auth settings are read at runtime.

## Development

- `pnpm --filter sibyl type-check`
- `pnpm --filter sibyl test:e2e` (Playwright against a production build)
- `WIKI_EDITOR_OPEN=1 pnpm dev` opens the editor locally.

## Agents

Rules are in [AGENTS.md](./AGENTS.md); architecture, data, editor, i18n, UI,
conventions and build notes start at [`agent-docs/`](./agent-docs/README.md).
