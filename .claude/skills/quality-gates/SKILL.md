---
name: quality-gates
description: "Tier 1 and Tier 2 quality gates: the numbered gate table every code change, story close, epic close and merge runs, each gate's scope and what it counts, and the notes that decide when a red result is pre-existing debt. Read before a commit, a close or a merge, or when a change needs its gates named."
user-invocable: true
---

# Quality gates

The canonical gate table. Tier 1 (rows 1-5, 21) runs on every change; Tier 2 (rows 6-20) runs at a story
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

Notes that cost a run when missed:

- **`npm run build` IS the frontend type-check**; `tsc -b` covers the whole `src` graph.
- **`npm test` is `vitest run --changed`**: changed-scope only, and can pass with zero tests; `test:full` is the real suite.
- **A story that adds a route, an OpenAPI path or an activity event type runs `npm run test:full` before its commit** (the Tier 1 `npm test` is changed-scope and misses the route-count and event-taxonomy suites). Epic 37's first close was blocked by three such reds (taxonomy allowlist, openapi route counts 66 vs 69); they belonged to a story gate, not the close.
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

Notes that cost a run when missed:

- **Gate 9 (Design audit) is parked, 2026-12-13.** It reads `SPINE_ROOT` (default
  `C:/CodeProjects/Personal/spine`), so it ran only on a machine with a spine checkout;
  `spine-foundation.yml` is dispatch-only for it. Its foundation subset exits 0 (`page-anatomy findings:
  0 of 665 total`, measured 2026-11-01 and 2026-12-13); the unfiltered `--full` run is a
  pinned-baseline measurement, not a gate (`269 error(s), 396 warning(s)`).
- **`check:reflow` was deleted, 2026-12-13.** Its selector read a `story` field `.github/page-inventory.json`
  never carried, so it measured 0 of 0. The WCAG 1.4.10 requirement stays in
  `docs/guides/design/page-archetypes.md`; reviving it needs a served measurement source, not a ledger edit.
- **One script is deliberately NOT a gate.** `check:token-values` needs `--before <rev>`: it proves a
  migration moved a name without moving its value, which is one change's question, not every close. Run
  it in that change. `check:gate-liveness` is an on-demand audit, not a gate — run it after adding a
  check script.
- **`check:load` is the one gate that also runs when you change a rule file, not code.** It fails when the
  always-on layer or any representative path exceeds its ceiling in `.github/agent-surface.json`, and it
  prints the full table either way. A new rule with a broad `paths` glob is a finding on the next run.
  The ceilings are a ratchet: lower one in the commit that earns it, never raise one to make room.
- **`check:system-map` is known-red on the epic-status work (owner decision, 2026-12-13):** it reports
  `docs/README.md` and `docs/coverage.md` stale, and emitting adds 155 status flips with no drift from code
  or docs. Emit-and-diff tells stale status from drift; the fix belongs in the epic records, not here.
- **Which gates run automatically is a decision (owner, 2026-12-13).** `ci.yml` runs gates 1, 2, 4, 6, 10
  and 21 only. The rest are dispatch-only (`design-gates`, `rule-budget`, `storybook-checks`,
  `frontend-audit`) or run by hand (`closure`, `solar-parity`, `spine-parity`, `doc-links`, the content
  validators). Run the ones your change touches; do not wire them all into CI.
- **`check:doc-links` is a ratchet, not a chase to zero.** Debt is pinned by identity (`file` + `target`) in
  `.github/doc-links-baseline.json`. A break not in the baseline is red and named on its own; a pinned entry
  that no longer breaks is red and asks you to lower it. Re-pin deliberately with
  `npm run check:doc-links -- --print-baseline` and review the diff — never just to get green.
- **`check:solar-parity` is driven by the gate tables above, not by a list of its own.** It reads every
  `npm run` in a numbered row and fails when the script does not exist, when no command in
  `.solar/commands.json` runs it, or when a solar command names a script nobody has. Adding a gate here
  and forgetting the solar command is exactly the failure it catches, so it runs after every table edit.
- **The Tier-2 commands share a fast path: `npm run gates -- <gate> ...`.** It runs each `node <file>` script
  as that process and the rest through `npm run`, under one npm invocation, printing each gate's exit code
  and duration. Measured 2026-11-01: the wrapper is ~540 ms per call, so the 13 cheap commands take **16.2 s
  one by one against 9.3 s**, gates unchanged. `npm run gates:changed` narrows the set first. Optimization,
  **never a substitute**: a close still runs them all.
