# Pages and routing

Vike file routing under `pages/`. Directories in parentheses — `(components)`,
`(models)` — are route-local code, not routes.

## Route files

| File | Use |
| --- | --- |
| `+Page.tsx` | Route component. Keep thin: shell + feature component. |
| `+data.tsx` | Server data, title/description, `Head` overrides. |
| `+Layout.tsx` | Only if the route family needs a different shell. |
| `_error/+Page.tsx` | Global error page. |

Public routes today: `/`, `/v2/**`, `/rules`, `/support`, `/gallery`,
`/status`, `/start`, `/info/*`. Redirects are centralized in
`renderer/+config.ts`; do not add redirects elsewhere. V2 pages live under
`pages/v2/**` and reuse the shared page modules/loaders; internal `Link`s
automatically keep the current version prefix (`shared/lib/site-version.ts`).
The bottom-right dock (`shared/components/site-dock.tsx`) hosts the version
switcher and the staff entry. `V1`/`V2` links appear only when `/site/access`
returns an authenticated `nickname` (cookie-backed session); the edit button
appears only on editable pages (`editableSitePage` in
`shared/lib/site-version.ts`) with `canEdit`. Entering edit mode turns the same
dock into the edit toolbar and hides the version links so navigating away cannot
drop a draft.

V1 and V2 now share one implementation: `pages/v2/+Page.tsx` re-exports the
home page, the route loaders are shared, and `renderer/+Layout.tsx` wraps every
page in `ArtParallaxPage` plus `LandingLayoutShell` with
`shared/styles/landing-v2.css`. Artwork still opts into pointer parallax with
`data-art-parallax` plus an `.art-parallax-media` layer, and shared sections
use the `data-v2-*` motion hooks.

## `+data.tsx`

```tsx
export async function data(pageCtx: PageContextServer) {
  const config = useConfig()
  const data = await mainClient.GET("/news/list", { headers: pageCtx.headers })

  config({
    title: wrapTitle(translate["pages.index.title"]()),
    description: translate["pages.index.description"](),
    Head: <link rel="canonical" href={getUrl(pageCtx)} />,
  })

  return { data: data.data?.data ?? [] }
}
```

- Use `useConfig` from `vike-solid/useConfig`, `getUrl`/`wrapTitle` from
  `shared/lib/helpers`, `translate` for strings.
- Return a plain object; components read it with `useData<Data>()`.
- Catch API failures and return an explicit `failed`/empty value. Never throw
  for an optional block.
- Pass `pageCtx.headers` to API calls that need request cookies.
- Do not set `document.title` in components.

## SSR and client

- `renderer/+config.ts` sets `ssr: true` and passes `snapshot` to the client.
  Keep it that way unless the whole page is client-only.
- `renderer/+Layout.tsx` owns the Reatom provider, header, footer, toaster and
  global styles. Do not duplicate them in a page.
- No `window`, `document`, `localStorage` or `Date`-dependent markup at module
  scope. Use `onMount`, `pageState.isClient` or an atom.
- `renderer/+server.ts` is Hono + Paraglide middleware; `+lang.ts` sets
  `<html lang>`. Locale is request-scoped; do not overwrite it globally.

## Section layout

- Full-page sections: `sectionVariant()` + `sectionVariantChild()` from
  `shared/styles/variants`.
- Content pages use `MainWrapperPage variant="with_section"` and a
  `full-screen-section` content block; do not invent a second page shell.
- The landing wrapper adds `landing-page`; its internal edges are defined in
  `shared/styles/tailwind.css`. Do not change global section borders for one
  page.
- `responsive` is the standard width wrapper; use it instead of ad-hoc
  `w-[90%]` values.

## States

Every async block renders three states:

- loading: `Skeleton` (sections) or a dedicated skeleton;
- error: readable message + retry;
- empty: explicit copy, not a blank area.

## Don'ts

- No API calls in `+Page.tsx`; put them in `+data.tsx` or a Reatom model.
- No business state in components, no `createSignal`/`createStore` for UI state.
- No raw `<a>` for internal routes; use `shared/components/link`.
- No per-page `<head>` duplication; extend `+data.tsx`.
