---
name: quality-gates-tier-2
description: "Tier 2 quality gates: the thirteen pre-merge, story-close and epic-close gates with their commands, scope and what each counts, plus the notes that decide when a red result is pre-existing debt. Read when closing a story or epic, or preparing to merge."
user-invocable: true
---

# Tier 2 — pre-merge, story close, epic close

Tier 1 (`quality-gates-tier-1`) runs on every change; these run at a close and at merge. **A gate appears
in exactly one place**, and nowhere else: any other doc points here or shows the command verbatim. No doc
defines its own gate set. Row numbers are permanent; a new gate takes the next free one.

## The table

| # | Gate | Command | Scope | Measures |
| --- | --- | --- | --- | --- |
| 6 | Full tests | `npm run test:full` | both | tests from the non-storybook frontend, backend and shared-utils vitest suites |
| 7 | Story tests + ledgers | `npm run test-storybook --workspace=@mandarin/frontend; npm run check:registry-stories; npm run check:module-boundaries; npm run check:page-inventory` | stories, always at merge | stories from the frontend storybook project; imports from shared dirs; pages from page-inventory.json |
| 8 | Design lint | `npm run design:lint` | `DESIGN.md` | linted DESIGN.md sections; none printed |
| 10 | Backend type-check | `npm run typecheck --workspace=@mandarin/backend` | backend | program files from the backend tsconfig; none printed |
| 11 | Frontend audit skill | `.github/skills/frontend-audit/SKILL.md` | frontend | UI, components, pages and userflows against uiux-fundamentals.md |
| 12 | Backend audit skill | `.github/skills/backend-audit/SKILL.md` | backend | backend modules against the boundary, validation and DI rules |
| 13 | Docs + AC + truth-check | BR/impl/design updated; every AC complete; doc-code truth-check; `npm run check:system-map; npm run check:doc-links` | blocking | surfaces from the system-map scoreboard; unresolved-link identities from `docs/**`, `.github/**` and root `*.md`, matched against the pinned baseline; and every backticked repo path in `DESIGN.md` (the contract doc), checked with **no** baseline — 42 cited, 0 missing |
| 14 | Design parity | `npm run check:design-parity` | `DESIGN.md` + `globals.css` | token/var pairs from DESIGN.md and globals.css |
| 15 | Name discipline | `npm run check:spine-parity` | `globals.css` + spine snapshot | var names from `:root` in globals.css and `tools/spine-token-names.json` |
| 16 | Class catalog | `npm run check:class-catalog` | the three stylesheets | classes from globals.css, components.css and animations.css |
| 17 | Rule surface budget | `npm run check:load` | `.github/instructions/**`, `copilot-instructions.md` | instruction files and representative paths from `.github/instructions` and `agent-surface.json` |
| 18 | Solar parity | `npm run check:solar-parity` | `.solar/commands.json`, `.solar/registry.json`, `.github/agents/` | gate commands parsed from the numbered rows of the gate tables |
| 19 | Content seed validation | `npm run validate:radical-content; npm run validate:grammar-content; npm run validate:chengyu-content` | `content/**` | records validated from `content/radicals/radicals.json` and `content/seed/phase2/{grammar-patterns,chengyu}.json` |
| 20 | Custom-property closure | `npm run check:closure` | `apps/frontend/src` + the two stylesheets `src/main.tsx` imports | `var(--name)` references resolved against a declared name, where "declared" includes the names the installed spine packages ship (resolved through their `exports`, exactly as the bundler does) — so a legitimate `--sp-*` read closes while a typo in that namespace still fails |

Notes that cost a run when missed:

- **Gate 9 (Design audit) is parked, 2026-12-13.** It passed (`page-anatomy findings: 0 of 665 total`)
  but it reads `SPINE_ROOT`, defaulting to `C:/CodeProjects/Personal/spine`: it only runs on a machine
  with a spine checkout, so as a numbered gate it was a local habit wearing a CI row. Parked until spine
  publishes the audit in a form a consumer can resolve — the way `check:closure` now resolves the two
  installed stylesheets through their `exports`. On demand it still works: `spine-foundation.yml` is
  dispatch-only for exactly that.
- **`check:reflow` was deleted, 2026-12-13.** Its selector read a `story` field that
  `.github/page-inventory.json` has never carried (20 entries, 0 with `story`), so it printed
  `0 selected` and could not measure. It had been pinned dead rather than fixed. The WCAG 1.4.10
  requirement stays in `docs/guides/design/page-archetypes.md`; the assertion left with the gate, and
  reviving it needs a served measurement source, not a ledger edit.
- **One script is deliberately NOT a gate.** `check:token-values` needs `--before <rev>`: it proves a
  migration moved a name without moving its value, which is one change's question, not every close. Run
  it in that change. `check:gate-liveness` is an on-demand audit, not a gate — run it after adding a
  check script.
- **`check:load` is the one gate that also runs when you change a rule file, not code.** It fails when the
  always-on layer or any representative path exceeds its ceiling in `.github/agent-surface.json`, and it
  prints the full table either way. A new instruction with a broad `applyTo` is a finding on the next run.
  The ceilings are a ratchet: lower one in the commit that earns it, never raise one to make room.
- **Gate 9's foundation measurement, kept as a record** (measured 2026-11-01 and again 2026-12-13):
  `design-audit:foundation` filters spine's audit to the page-anatomy, mode/chrome and session/route laws
  and exits 0 — `page-anatomy findings: 0 of 665 total`. The unfiltered `--full` run
  (`npm run design-audit`) is a **pinned-baseline measurement, not a gate**: it exits 1 at
  `269 error(s), 396 warning(s) in 665 finding(s)` against a floor of 249/436/685.
- **`check:system-map` is known-red and deferred to the epic-status work (owner decision, 2026-12-13).** It
  reports `docs/README.md` and `docs/coverage.md` stale, and `npm run generate:system-map` emits **155 lines of
  status flips** (`ratified` → `review`, `active` → `review`, …) with **no** drift from code or docs — measured
  by emitting and diffing, then reverting. That is a status-derivation question owned by the epic records, so
  it is fixed there, not here. Do not green it by accepting the status changes, and do not read the red as
  drift from your change: emitting and diffing is how you tell the two apart.
- **Which gates run automatically is a decision, not an oversight (owner, 2026-12-13).** Only gates 1-6 run on
  push/PR through `ci.yml`. The rest are deliberately off — `design-gates`, `rule-budget`, `storybook-checks`
  and `frontend-audit` workflows are dispatch-only, and `closure`, `solar-parity`, `spine-parity`, `doc-links`
  and the content validators are run by hand. Run the ones your change touches; do not "fix" this by wiring
  them all into CI, which is how the gate surface grew past what anyone ran.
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

Rows 1-5 and 21, and their notes, are in `quality-gates-tier-1`.
