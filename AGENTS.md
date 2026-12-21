# AGENTS.md - working in atlas

Monorepo with several web apps and shared packages. Every app is an independent
deployable with its own stack, build and deploy path. Read the app's README and
agent docs before changing it.

## Hard rules

- **Never commit, push, merge or deploy without an explicit request.** Ask about
  scope first: the working tree may contain another task's changes. A commit is
  not permission to push: ask for each step, and one question may cover both only
  when it is answered before anything is staged. Do not invent a deploy step, and
  never ship from a dirty tree without confirming what ships. This overrides
  earlier "commit and push" instructions for a task.
- **One package manager.** The workspace uses `pnpm` and `pnpm-lock.yaml`; never
  add npm/yarn lockfiles. Apps whose scripts call `bun` run them with bun - use
  what the app's `package.json` declares.
- **Secrets stay out of the repo, logs and images.** Runtime secrets live in the
  host env files; public build-time values (`VITE_*`, `PUBLIC_ENV__*`,
  `NEXT_PUBLIC_*`) come from repo variables with no workflow defaults. Private
  packages need a token passed as a BuildKit secret or a local env var, never as
  `ARG`/`ENV` and never committed.
- **No direct host access.** Never ssh/scp/rsync/docker or docker compose into
  `i-m` or the production host, and do not add such a step. Container deploys are
  CI-built images pulled by the host; host, registry and compose changes belong
  to the infra repo.
- **Deploy only on an explicit request**, by pushing the app branch or running
  its workflow.
- **Do not edit generated files** - Paraglide output, generated icon sprites,
  `dist` and similar build artifacts. Regenerate them with the app's script.

## State and logic

- **No view-layer state.** State, forms and async work belong to Reatom models:
  `atom`, `action`, `reatomAsync`, `withAssign`, `onConnect`, `ctx.schedule`.
  Components only render and read atoms through the app's binding. Do not keep
  view state in React hooks, Solid signals, context or refs.
- **Local UI state is state too**: open/closed, hover, active tab and drafts go
  to atoms, not to components.
- Apps may extend these rules with naming and provider details, but must not
  contradict them.

### React apps

`minotaur` and `sibyl` share these rules.

- Do not use `useMemo`, `useCallback`, `useReducer` or `useContext` for
  business or UI logic. `useState` is allowed only for super-simple primitive UI
  state (boolean/string/number) that is local to the component and has no
  business meaning; anything shared, derived or async goes to Reatom.
  `useEffect` is allowed only in rare integration cases with a written
  justification and explicit user approval; never as a state container. Any
  other React hook is excluded unless it is a boundary connector or has explicit
  user approval.
- Connect components with `reatomComponent` + `ctx.spy`; `useAtom`/`useCtx` from
  `@reatom/npm-react` are for library components that require a hook.
- `useRef` is for DOM access only (focus, measurements, file inputs, editor
  instances), never as a state container.
- Integration hooks stay at the boundary: `usePageContext`, `useConfig`,
  `useEditor`, `useEditorState`, `useInView` and similar may only connect a
  framework/library, never hold feature state.
- Existing UI primitives may use React hooks internally; do not copy that
  pattern into new feature code.

### Solid apps

`taurus` uses Solid + Reatom.

- No Solid signals, stores or context for business or UI state; use `useAtom` /
  `useCtx` from `@reatom/npm-solid-js` and read atom accessors in JSX.
- DOM refs are for element access only, never as a state container.

## Layout

- `apps/*` - deployable apps. Each has its own README/docs, build, checks and
  deploy; app-specific agent rules live next to the app. App agent docs live in
  `apps/<app>/agent-docs/`; the rules in this file apply to every app and take
  precedence.
- `pkgs/*` - shared packages (configs, UI, shared libs). Consume them through
  workspace dependencies, never through relative paths into another workspace.
  App-local aliases are declared in that app's tsconfig/vite config.
- `standards/` - repo-wide conventions: maintaining and Plane.

## Commands

The supported toolchain is Node 24 (`.nvmrc`) and pnpm 12.4.2
(`packageManager` in `package.json`).

```bash
pnpm install
pnpm --filter <app> dev
pnpm --filter <app> type-check
pnpm --filter <app> lint
pnpm type-check        # every workspace that defines the script
```

Prefer the app's own scripts: some apps use bun, some have e2e suites. A root
`pnpm <script>` runs that script in every workspace where it exists; use the
filter for one app.

## Local image builds

`scripts/build-local.sh <app...>` builds atlas images with buildx using the
local Docker daemon by default. Public app URLs come from the gitignored
`apps/<app>/.env` / `.env.local` files (copy the matching `.env.example`);
`REGISTRY_HOST` is supplied by the environment or the workspace
`local-build.sh`. Do not point atlas builds at `i-m` from agent-managed commands.

## Checks before finishing

- Type-check and lint the app you touched; run its e2e when the change covers a
  tested flow.
- Generated code may need regeneration before type-check; follow the app docs.
- Lefthook hooks call `node`. If Node is missing, ask before bypassing the hooks;
  do not silently disable them.
- Generated API types and contracts are not hand-edited: change the source and
  regenerate.

## Deploy

Container apps (`minotaur`, `taurus`, `sibyl`) deploy by push to `main`.
`.github/workflows/build-<app>.yml` builds a `linux/amd64` image and pushes
`registry.fasberry.fun/prod/<app>:latest` plus `:sha-<commit>`. Rollout is
manual: `ssh i-m '/opt/main/mc deploy prod <app>'`.

- Required repo secrets: `REGISTRY_USERNAME`, `REGISTRY_PASSWORD`; add
  `NODE_AUTH_TOKEN` only when the build installs private packages.
- Rollback is a compose change to `:sha-<commit>` on the host, not a rebuild.
- `taurus` builds a plain Node server entry and ships as a container image.
- Verify the public health/status endpoint after a rollout and report the image
  digest, not just "deployed".

## Contracts and build size

- Generated clients live in `pkgs/shared/types/gen/` (`main` and `panel`):
  regenerate with `pnpm openapi:prod` / `pnpm openapi:dev`, and let
  `pnpm openapi:check` guard the checked-in types. Prod URLs come from
  `pkgs/shared/.env.local` (`API_MAIN_OPENAPI_URL`, `API_PANEL_OPENAPI_URL`,
  optional `API_PANEL_AUTHORIZATION_KEY`); never commit it.
- `scripts/build-size.mjs` measures the gzipped output of `minotaur`, `taurus`
  and `sibyl` and posts it to glaux (`build_metrics`). `BUILD_METRICS_TOKEN`
  must match the host glaux env; `pnpm --filter taurus size` prints a local
  report.

## Issue tracking

Work is tracked in Plane (project Biomebay); the label and priority convention
is in `standards/PLANE.md`. Agent-created issues get `AI` plus the app label;
audit batches include mid severity and above unless asked otherwise.

## Commits

Conventional commits, short and lowercase. Ask before committing, stage only your
scope, and leave unrelated changes in the tree untouched.

## Infra boundary

Host topology, compose files, Traefik, the registry and the rollout live in
`biomebay/infra`. This repository builds and publishes images only: no host
names, ports, paths or deploy commands belong here.
