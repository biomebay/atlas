## Overview

Project web-app for minecraft server at `https://app.fasberry.fun`: auth and profiles, server control, lands and
worlds, ratings, store, tasks, news and settings.

## Stack

React, Vike, Vite, TypeScript, Bun, Reatom v3, Tailwind CSS v4, Ark UI, TipTap.

## Installation / Setup

```bash
bun run dev
```

Public `VITE_*` values are read from `apps/minotaur/.env` (see `env.d.ts` for the
full list); CI resolves them in `.github/workflows/build-minotaur.yml` from the
repository variables, with the prod values as defaults.

## Deploy

The app image is built on push to `main`. Release and rollout are owned by
`biomebay/infra`; this repository does not describe host steps.

## Development

- `bun run dev` - dev API; public `VITE_*` values come from `apps/minotaur/.env`.
- `bun run dev:prod` - production API; browser calls go through the Vite proxy
  (`/api`, `/panel-api`) to avoid CORS.
- Checks: `bun run type-check`, `bun run lint`, `bun run circular-check`.

## Agents

Rules and architecture notes are in [AGENTS.md](./AGENTS.md) and [`agent-docs/`](./agent-docs).
The typed API client is generated from the OpenAPI schema in
`pkgs/shared/types/gen`; regenerate it with `pnpm openapi:prod`.

## Resources

[Vike](https://vike.dev/) · [React](https://react.dev/) ·
[Tailwind](https://tailwindcss.com/) · [Reatom](https://reatom.dev/) · [Vite](https://vitejs.dev/)
