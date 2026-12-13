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
| 9 | Design audit | `npm run design-audit:foundation` | frontend | page-anatomy, mode/chrome and session/route findings from spine's audit of `apps/frontend/src`; prints `page-anatomy findings: N of M total`, and N must be 0 |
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

- **Two scripts are deliberately NOT gates.** `check:token-values` needs `--before <rev>`: it proves a
  migration moved a name without moving its value, which is one change's question, not every close. Run it
  in that change. `check:reflow` is pinned red until a served-app measurement source exists (0 of 20 pages
  carry a `story`); do not green it by editing the ledger. `check:gate-liveness` is an on-demand audit, not
  a gate — run it after adding a check script.
- **`check:load` is the one gate that also runs when you change a rule file, not code.** It fails when the
  always-on layer or any representative path exceeds its ceiling in `.github/agent-surface.json`, and it
  prints the full table either way. A new instruction with a broad `applyTo` is a finding on the next run.
  The ceilings are a ratchet: lower one in the commit that earns it, never raise one to make room.
- **Gate 9 is the foundation variant, and it passes**: `design-audit:foundation` filters spine's audit
  to the page-anatomy, mode/chrome and session/route laws and exits 0 (measured 2026-11-01:
  `page-anatomy findings: 0 of 639 total`). The unfiltered `--full` run (`npm run design-audit`) is a
  **pinned-baseline measurement, not a gate**: it exits 1 at `219 error(s), 420 warning(s) in 639
  finding(s)` against a floor of 249/436/685, and stays out of CI on purpose.
- **`check:system-map`**: a *generated block is stale* red is always yours — run `npm run generate:system-map`.
  Any other red is pre-existing debt: compare against the base, never chase zero.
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

Rows 1-5, and their notes, are in `quality-gates-tier-1`.
