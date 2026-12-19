# Quality gates — Tier 2 notes

Read this file before running Tier 2, or when a Tier 2 gate is red. The core `SKILL.md` names it.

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
- **`check:system-map` is a drift gate, not an owner exception.** It was red on 2026-12-13 (epic-status work: the map and `docs/coverage.md` went stale). It passes on 2026-12-19 after the epic-37 close regenerated them. When it is red again, the sources changed without a regenerate: run `npm run generate:system-map` and commit the output with the change that moved the sources. Do not hand-edit the map.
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
