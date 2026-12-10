# Views

How pages, layouts and feature components are built in minotaur.

## Routing files (Vike)

The route tree is the `pages/` tree. A route directory may contain:

| File | Purpose |
| --- | --- |
| `+Page.tsx` | Page component; default export. Owns the route shell. |
| `+title.ts` | `export default wrapTitle("...")`; the browser title suffix. |
| `+guard.ts` | Server-side permission guard; `throw redirect(...)` when denied. |
| `+config.ts` | Page config; set `ssr` only when the page overrides the default. |
| `+Layout.tsx` | Layout shared by child routes (e.g. the private panel). |
| `+data.ts` | Server data / metadata for prerendering; uses `vike-react/useConfig`. |
| `+Wrapper.tsx` / `+Head.tsx` | Only when the route family needs a custom shell. |
| `@param/` | Dynamic segment, e.g. `pages/news/@id/`. |

Rules:

- `+Page.tsx` owns the header, wrappers and page model; heavy feature components
  stay in `shared/components/app/<feature>/`. A light page may keep its
  components inline. Do not turn the page into a god component.
- Route-local helpers may live next to the page, but shared code goes under
  `shared/`.
- Do not invent a new routing convention; follow the existing Vike files.

## Feature component

A feature component is a normal React function component (or `reatomComponent`
when it reads atoms reactively) that:

- reads state via `useAtom`/`reatomComponent`/`useUpdate` from
  `@reatom/npm-react`;
- dispatches actions from the model;
- renders `shared/ui` primitives;
- has no `useMemo`/`useCallback`/`useReducer`/`useContext`; `useState` is
  allowed only for super-simple primitive UI state (boolean/string/number) local
  to the component. `useRef` is DOM-only, and `useEffect` needs a written
  justification and explicit user approval. Any other hook is excluded unless
  it is a boundary connector or explicitly approved.

`reatomComponent` is preferred for components that subscribe to atoms. Plain
components are fine for pure presentation and accept props.

## Private panel pages

Private routes live under `pages/private/`:

```tsx
// pages/private/store/+Page.tsx
import { reatomComponent } from "@reatom/npm-react";
import { Components, StoreFilters, StoreHeader, Wrapper } from "@/shared/components/app/private/economy/store";
import { storeState } from "@/shared/components/app/private/economy/models/store.model";

export default reatomComponent(({ ctx }) => {
  const target = ctx.spy(storeState.searchParamTarget);

  return (
    <Wrapper>
      <StoreHeader />
      {target === "view" && <StoreFilters />}
      <Components />
    </Wrapper>
  );
}, "StorePage");
```

- Wrap the content in `SectionWrapper` + `WithHeader` for consistent spacing.
- `SectionWrapper` is always `p-3`; do not override its padding or nest one
  inside another. Page roots use `flex flex-col gap-2 w-full h-full`; tabs sit
  above the cards.
- `private/<feature>/` owns the feature components and its `models/`; shared
  panel UI stays in `private/shared/components/` (`ui`, `panel-section`, `panel-tabs`,
  `actions-header`, `sidebar`), and `private/shared/models/` is only cross-feature
  state and factories.
- Page-level composition (header, wrappers, `createPageModel`) lives in
  `pages/private/*/+Page.tsx` when the page has one; feature components and
  models stay in `private/<feature>/`.
- The `pages/private/+Layout.tsx` already renders the sidebar.
- Add `+title.ts` for every private page; add `+guard.ts` with
  `guardPanelPage` when the page has its own permission. `/private/profile`
  inherits the panel guard.
- Add the sidebar link, tabs and guard permissions to the server panel manifest
  (`aether/apps/thunderbird/src/modules/private/panel-manifest.ts`).

## SSR

- Vike SSR is the default; a page overrides it only when it has a reason.
- Server-only data comes from the page context/snapshot, not from `window`.
- Use `+data.ts` for metadata; use models and `withSsr` for state that must
  survive the server-to-client boundary.
- Guard browser APIs (`window`, `document`, `localStorage`) at module scope with
  `typeof window` or `ENVIRONMENT`; never run them during SSR.

## Loading and errors

Every async view shows three states:

- first load: `PageLoader` (or `Skeleton` for a section);
- error: `ErrorBlock` with a readable title; mutations also use
  `notifyAboutRestrictRole`/`toast`;
- empty: an explicit empty state, not a blank area. After `pending` and `error`,
  `!data` is the empty state for a list model (empty responses are normalized to
  `null`, see `models.md`); if a model keeps `[]`, check `isEmptyArray(data)`.
  Render it with `shared/ui/empty-state`: `block` for pages and sections,
  `inline` for dense panels, tables and widgets (`Noop` is the inline alias).
  In the private panel, top-level section lists use `block`, table rows and
  dialogs use `inline`. One icon, one sentence and at most one action.

## Do not

- Do not put API calls, validation or permission checks in JSX or event
  handlers; use the page model or a feature model.
- Do not move a heavy feature tree into the page; a light page may keep its
  components and page model inline.
- Do not use raw `fetch`, `document` queries or manual DOM manipulation.
- Do not add a second state system (React context, Zustand, Redux, signals).
