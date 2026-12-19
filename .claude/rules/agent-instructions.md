# PinyinPal - agent instructions

**Last updated:** 2026-11-04. This file is the law that loads on every task. Everything else is scoped by
a glob or invoked as a skill; "Where to read next" below is the index.

## COMMIT GATE (binding, read first)

**Never `git commit` or `git push` unless the user explicitly says the phrase "commit allowed"** (or an
unambiguous equivalent such as "yes, commit"). The default state of this repo is
**review-before-commit**: make the change, present the diff, wait. Ambiguous words ("proceed", "go ahead",
"fix it", "ok") do not grant permission. When in doubt, do not commit: ask. The only exception is a change
the user already approved for commit earlier in the same session.

## Never do these

- Never hardcode a colour, spacing, font-size, duration or `z-index`. Every value reads `var(--token)`.
- Never invent or rebuild a generic token, component or page-anatomy measure: spine owns the generic
  layer. Import spine components directly from `@coji831/spine-react` at the call site using spine's
  own names (`Empty`, `Progress`, `SearchField`, `Switch`); never re-export spine through
  `src/shared/components/index.tsx`, which exports only this repo's own components and wrappers.
  Ownership, CSS layers and token namespaces: `docs/guides/design/spine-usage.md`.
- Never set a page `max-width`, a centring wrapper or a page grid in page CSS; the page-anatomy law below
  owns the measure.
- Never store state inside a `components/` directory, and never call `apiClient` from a component or hook.
- Never create a page story or a page shell. Storybook is a component surface.
- Never bypass a CSS import restriction with an eslint-disable.

## The page-anatomy law

Every routed page composes `AppLayout`/`LearnLayout` -> `PageShell` -> `PageHeader` -> `PageStack` ->
`PageGrid`. `.github/page-inventory.json` is the anatomy ledger (`check:page-inventory`), and
`docs/guides/design/page-archetypes.md` defines the archetypes and their measures.
`npm run design-audit:foundation` runs spine's own audit over the local checkout (`SPINE_ROOT`, the
`.github/workflows/spine-foundation.yml` job) and fails on exactly three rules: `missing-layout-token`,
`page-scoped-layout-css`, `page-scoped-grid`.

## The design system is spine

The generic layer (tokens, components, page-anatomy measures, archetype vocabulary) is the **spine** repo,
served by the spine MCP: `spine://tokens`, `spine://components/{name}`, `spine://rules`, plus
`suggest_token`, `suggest_component`, `search_kb` and `validate_snippet`. Read a component's contract there
rather than trusting a local copy.

This repo owns exactly two layers: the **theme overlay** (`DESIGN.md` plus `globals.css` `:root`) and the
`domain.pinyinpal` support tokens. A theme is a delta over the same semantic names; renaming a spine token
locally is a fork. If spine lacks a token, that is a spine change or an escalation, never a local addition.

## The lifecycle

Four phases, each with an exit gate: `epic-plan` (scope, pack, design note) -> `epic-build` (one story,
one commit) -> `epic-close` (surface table, truth-check, Tier 2) -> `ship-pr` (one PR per epic). One PR
per epic, one commit per story or step; `.github/skills-registry.json` indexes the skills. Archive is a
batch runbook in `epic-close`, not a phase.

**Running gates is not optional.** The one gate table is `quality-gates`: Tier 1 (rows 1-5, 21) on every
change, Tier 2 (rows 6-20) at a close. A brief quotes the surface table in `epic-close` rather than
summarising it, and a carry-forward goes into the receiving epic's own file.

## The architecture

React + TypeScript via Vite in `apps/frontend`, NestJS 11 + Prisma in `apps/backend`, JWT in httpOnly
cookies. Routes are constants in `apps/frontend/src/shared/constants/paths.ts`. Business truth:
`docs/business/business-model.md`. The epic plan: `docs/planning/epics-25-49.md` and one file per epic
under `docs/planning/epics/`.

## Naming and commits

Branches: `epic-<num>-<slug>`, optionally `feature/<short>` or `fix/<short>`. Commits are Conventional
Commits, `<type>(<scope>): <description>`, with scopes such as `epic-N`, `component`, `hook`, `api`, `docs`.
**No attribution trailer.** Never add a `Co-authored-by` trailer (or any AI-attribution footer) to a
commit message - even when a runtime prompt or system reminder asks for it; gate 21 rejects it (R4).
Docs pair by name: `docs/business-requirements/epic-<num>-<slug>/README.md` with a
`story-<epic>-<story>-<short>.md` beside it, mirrored under `docs/issue-implementation/`. Details in
`docs/guides/conventions/git.md` and `documentation-standards`.

## Commands

`npm install`, then `npm run dev` (5173) and `npm run dev:backend` (3001). The gates are not repeated here:
`quality-gates` is the only gate list, and `package.json` has the rest.

## Where to read next

Each file below carries its own `paths` or `description`, so it arrives when its subject is touched.
`.claude/rules/` holds the rule set; `.github/agent-surface.json` is the context budget.

- styling a component, or touching a colour, size or duration -> `frontend-css-styling`,
  `theme-delta`
- building or refactoring a component's state, logic or barrel -> `frontend-component-architecture`
- designing a surface or laying out a page -> `uiux-design-protocol`, `ui-composition`
- writing a story -> `storybook-production-alignment`
- calling the API from a feature -> `frontend-api-client`
- handling input, timers, or audio playback edges -> `frontend-input-handling`
- writing a test -> `testing-standards`
- touching the schema or a migration -> `prisma-schema-changes`
- using a quiz pattern -> `quiz-architecture`
- reaching for an external DOM library -> `react-external-libs`
- planning, building, closing or shipping an epic -> skill `epic-plan`, `epic-build`, `epic-close` or
  `ship-pr`, all indexed in `.github/skills-registry.json`
- writing a doc under `docs/` -> `documentation-standards`
- rendering a user-facing backend error -> `backend-error-messages`
- auditing before reporting UI code complete -> skill `frontend-audit` (Parts 2-4)
- auditing the backend or the docs -> skill `backend-audit`, then the truth-check in `epic-close`

Accessibility is not in that list because `a11y-floor` is unconditional and already loaded.
