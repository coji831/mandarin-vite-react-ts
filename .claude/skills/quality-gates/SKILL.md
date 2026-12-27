---
name: quality-gates
description: "Tier 1 and Tier 2 quality gates: the numbered gate table every code change, story close, epic close and merge runs, each gate's scope and what it counts, and the notes that decide when a red result is pre-existing debt. Read before a commit, a close or a merge, or when a change needs its gates named."
user-invocable: true
---

# Quality gates

The canonical gate table. Tier 1 (rows 1-5, 21) runs on every change; Tier 2 (rows 6-20, 22, 24) runs at a story
close, an epic close and a merge. **A gate appears in exactly one place**, and nowhere else: any other doc
points here or shows the command verbatim. No doc defines its own gate set. Row numbers are permanent; a
new gate takes the next free one.

## Tier 1 — every code change

| # | Gate | Command | Scope | Measures |
| --- | --- | --- | --- | --- |
| 1 | Format | `npm run format` / `npm run format:check` | both | matched files from the format globs; none printed |
| 2 | Lint | `npm run lint` (0 errors) | both | linted files across both workspaces; none printed |
| 3 | CSS lint | `npm run lint:css --workspace=@mandarin/frontend` | frontend | linted stylesheets from the `src/**/*.css` glob; none printed |
| 4 | Type-check + build | `npm run build` | both | workspace builds from the package.json workspaces list; none printed |
| 5 | Tests, changed scope | `npm test` | both | changed-scope tests from the non-storybook frontend and backend vitest projects |
| 21 | Commit message | `npm run check:commit-message` | both | non-merge commits in <merge-base(main, HEAD)>..HEAD: type, scope, description and the 72-character subject limit |
| 23 | Env template | `npm run check:env-template` | local | variable names read by tracked code against those listed in `.env.example` |

Notes that cost a run when missed:

- **`npm run build` IS the frontend type-check**; `tsc -b` covers the whole `src` graph.
- **`npm test` is `vitest run --changed`**: changed-scope only, and can pass with zero tests; `test:full` is the real suite.
- A route or event-type change runs `npm run test:full` (Tier 1 misses those suites).
- **Gate 21 reads git history, not the working tree**; an empty range passes.
- **Two fast paths, neither a substitute.** `format:check:changed` runs gate 1 over changed and
  untracked files (~1 s vs 22 s). `gates:changed` picks gates from changed paths and **fails open**
  on a manifest, unknown path or unreadable git state. A close still runs the full sweep.

## Tier 2 — pre-merge, story close, epic close

| # | Gate | Command | Scope | Measures |
| --- | --- | --- | --- | --- |
| 6 | Full tests | `npm run test:full` | both | tests from the non-storybook frontend, backend and shared-utils vitest suites |
| 7 | Story tests + ledgers | `npm run test-storybook --workspace=@mandarin/frontend; npm run check:registry-stories; npm run check:module-boundaries; npm run check:page-inventory` | stories, always at merge | stories from the frontend storybook project; imports from shared dirs; pages from page-inventory.json |
| 8 | Design lint | `npm run design:lint` | `DESIGN.md` | linted DESIGN.md sections; none printed |
| 10 | Backend type-check | `npm run typecheck --workspace=@mandarin/backend` | backend | program files from the backend tsconfig; none printed |
| 11 | Frontend audit skill | `.claude/skills/frontend-audit/SKILL.md` | frontend | UI, components, pages and userflows against uiux-fundamentals.md |
| 12 | Backend audit skill | `.claude/skills/backend-audit/SKILL.md` | backend | backend modules against the boundary, validation and DI rules |
| 13 | Docs + AC + truth-check | BR/impl/design updated; every AC complete; doc-code truth-check; `npm run check:system-map; npm run check:doc-links` | blocking | surfaces from the system-map scoreboard; unresolved-link identities from `docs/**`, `.github/**` and root `*.md`, matched against the pinned baseline; and every backticked repo path in `DESIGN.md` (the contract doc), checked with **no** baseline — 42 cited, 0 missing |
| 14 | Design parity | `npm run check:design-parity` | `DESIGN.md` + `globals.css` | token/var pairs from DESIGN.md and globals.css |
| 15 | Name discipline | `npm run check:spine-parity` | `globals.css` + spine snapshot | var names from `:root` in globals.css and `tools/spine-token-names.json` |
| 16 | Class catalog | `npm run check:class-catalog` | the three stylesheets | classes from globals.css, components.css and animations.css |
| 17 | Rule surface budget | `npm run check:load` | `.claude/rules/**`, `agent-instructions.md` | rule files and representative paths from `.claude/rules` and `.github/agent-surface.json` |
| 18 | Solar parity | `npm run check:solar-parity` | `.solar/commands.json`, `.solar/registry.json`, `.claude/agents/` | gate commands parsed from the numbered rows of the gate tables |
| 19 | Content seed validation | `npm run validate:radical-content; npm run validate:grammar-content; npm run validate:chengyu-content` | `content/**` | records validated from `content/radicals/radicals.json` and `content/seed/phase2/{grammar-patterns,chengyu}.json` |
| 20 | Custom-property closure | `npm run check:closure` | `apps/frontend/src` + the two stylesheets `src/main.tsx` imports | `var(--name)` references resolved against a declared name, where "declared" includes the names the installed spine packages ship (resolved through their `exports`, exactly as the bundler does) — so a legitimate `--sp-*` read closes while a typo in that namespace still fails |
| 22 | Parity | `npm run test:parity` | `packages/srs-core` (fixtures, runner, suite) and the pinned ts-fsrs | the shared fixtures run through the BE and FE vitest projects with exact equality on every serialized output field |
| 24 | Screens | `npm run e2e:screens --workspace=@mandarin/frontend` | frontend | the screens listed in `apps/frontend/e2e/screens.e2e.mjs` against their wireframe frames; CI job `screens` |

Notes that cost a run when missed: read `references/tier2-notes.md` before running Tier 2 or when a Tier 2 gate is red (gate 9 parked, `check:reflow` deleted, `check:doc-links` ratchet, the fast paths).
