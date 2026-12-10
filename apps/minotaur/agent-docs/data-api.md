# Data and API

All remote data goes through the generated OpenAPI clients. No raw `fetch`, no
hand-written response types where an operation exists.

## Clients

| Client | Base URL | Use |
| --- | --- | --- |
| `client` | `VITE_API_URL` (`api.fasberry.fun`) | Public + main API, user data, panel routes under `/privated/*` |
| `panelClient` | `VITE_PANEL_API_URL` (`panel.fasberry.fun`) | Panel-only API (glaux) |

Both live in `shared/api/client.ts`; the ergonomic wrapper is
`shared/lib/client-wrapper.ts`:

```ts
import { client } from "@/shared/lib/client-wrapper";

const users = await client.get("/privated/user/list", {
  params: { query: { limit: 20 } },
});
const user = await client.get("/privated/user/{nickname}", {
  params: { path: { nickname } },
});
const created = await client.post("/privated/things/create", { json: body });
```

- Paths, query, path params and JSON bodies are inferred from the generated
  schema. Do not pass explicit generics; they shadow the path type.
- Calls are plain promises: no `.pipe()` and no `.exec()`.
- `params.query` is URL-encoded; `params.path` fills `{placeholders}` and is
  required when the path declares them.
- The wrapper unwraps `{ data }`, throws `Error` on non-2xx with the API error
  string, and supports `signal` (pass `ctx.controller.signal` from Reatom),
  `headers`, `json`, `body` (FormData), `timeout` and `retry`.
- Cookies are included (`credentials: "include"`); never add auth headers
  manually.

**Undocumented endpoints.** `client.raw` is only for operations the contract
does not describe: missing request/response schemas or routes absent from the
generated spec. Keep the local type explicit:

```ts
const rates = await client.raw.get<RatesPayload>("/privated/economy/rates");
```

Everything else uses the typed methods, including path params with `{placeholders}`.

## Types

The API contract is generated from the backend OpenAPI spec:

- The generated schemas live in `pkgs/shared/types/gen/{main,panel}/schema.ts`;
  import them via `@repo/shared/types/gen/api/{main,panel}.schema`.
- Permission names and the `PERMISSION` map live in
  `pkgs/shared/types/gen/api/permissions.ts`.
- Regenerate from the repo root with `pnpm openapi:prod` (or `openapi:dev`
  against local services). Never hand-edit the generated `main`/`panel`
  schemas; the `api` re-exports and `permissions.ts` are maintained by hand.
- Operation helpers in `declare.d.ts`:
  `ExtractApiData<"operationId">`, `ExtractApiBody`, `ExtractApiParams`,
  `ExtractApiErr`. The operation IDs are the keys of the generated `operations`
  map; copy them exactly from the schema (they may contain hyphens, e.g.
  `getServers-with-map`).
- `ExtractApi*` is bound to the main API schema. For panel-only endpoints use
  `panelClient` and type the result explicitly or infer it from the call.
- Backend changes require a new OpenAPI generation before the frontend type
  check passes; do not patch the frontend types by hand.

## Response envelope

All API routes return `{ data: ... }` or `{ error: "..." }`; the wrapper
handles the envelope. In models use the wrapper, never raw `fetch` or
`res.json()`. For operations without a documented response, `ExtractApiData`
may resolve to `never`; prefer `client.raw` with a local type.

## Errors

- Models handle API errors in `onReject`; views render `ErrorBlock`/toasts.
- `notifyAboutRestrictRole(error)` maps permission/restriction errors to the
  shared alert; use it for mutations that can be denied.
- `toast.success` for a completed mutation; one toast per action, not in both
  the model and the view.
- Never swallow an error silently in a mutation.

## Permissions and auth

- Auth is cookie-based; `/me` is loaded into the SSR snapshot as `currentUser`.
  For users with `config.panel.read`, `/privated/panel/manifest` is loaded as
  `panelManifest` in the same snapshot.
- Permission names are lowercase (`servers.read`, `servers.update`,
  `releases.read`, `economy.write`). Use `PERMISSION` from
  `@repo/shared/types/gen/api/permissions`; the server catalog lives in
  `aether/apps/thunderbird/src/shared/constants/permission-catalog.ts`.
- Guards only decide whether the UI renders. The API is the security boundary;
  do not rely on hiding a button.
- A denied mutation must still be safe: the backend re-checks the permission.

## Pagination and filters

- Cursor pagination uses `PaginatedMeta` (`endCursor`, `hasNextPage`).
- Keep query/filter values in atoms; pass them as `params.query` in the model,
  not in the component.
- When a mutation changes the list, update `dataAtom` or reset the fetch cache;
  do not keep a second copy of the list in a component.
