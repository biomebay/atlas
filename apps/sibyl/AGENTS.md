# Agent rules

## Git

Follow the repository rules in [`atlas/AGENTS.md`](../../AGENTS.md#hard-rules): ask
before every commit and every push, and never treat a commit as permission to
push.

## State and logic

The React baseline is in
[`atlas/AGENTS.md`](../../AGENTS.md#react-apps): no view-layer state, Reatom
models own state and logic, components only render, refs for DOM only.

Wiki specifics:

- Models live under `shared/models/` or next to the feature they belong to.
- The locale is an atom too: `$locale` in `shared/models/locale.model.ts`, filled
  once by `shared/components/app/locale-sync.tsx` from the server value. No React
  context.
- Naming and provider conventions are in
  [`agent-docs/conventions.md`](agent-docs/conventions.md).

## Context

Architecture, data, editor and UI documentation for agents lives in `agent-docs/`,
starting at `agent-docs/README.md`.
