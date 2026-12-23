---
purpose: "Story 47-G6 - telemetry feature design doc (open item I) and the backend design doc module list corrected to the 29 modules in the tree (open item F)"
status: completed
last-verified: 2026-12-22
type: story
---

# Story 47-G6: Telemetry design doc and module count

**Status:** completed (2026-12-22)

## Requirement

**As a** platform owner, **I want** the telemetry feature documented and the backend design doc's module list true, **so that** the docs match the 29 modules and features in the tree.

- The backend design doc `apps/backend/docs/design.md` declared 23 of 29 modules. The generator flagged this (`docs/coverage.md`): missing assistant, bridge, exam-prep, pivot, retrieval, telemetry. The count of directories under `apps/backend/src/modules` is 29 (re-measured 2026-12-22).
- `apps/frontend/src/features/telemetry/` exists and had no `docs/design.md`. The backend module `apps/backend/src/modules/telemetry/` has no `docs` folder; the backend design doc covers it.
- The 47 close record said there was no telemetry feature folder. That was stale: the frontend feature folder exists.

### Acceptance criteria

- [x] `apps/frontend/src/features/telemetry/docs/design.md` is written (the frontend features convention in `apps/frontend/src/features/README.md`), covering the reports page and the KPI report. Written 2026-12-22; `type: design`, front matter per `.claude/rules/documentation-standards.md`. The story asked for it, so it is written.
- [x] `apps/backend/docs/design.md` lists the 29 backend modules, copied from the directory listing. Its `covers` front matter, the module tree (six entries added: assistant, bridge, exam-prep, pivot, retrieval, telemetry), the "Modular Monolith" count (27 to 29) and the root-module wiring count (25 to 27, measured as the `../modules/` imports in `apps/backend/src/nest/app.module.ts`) are corrected by hand.
- [x] `npm run check:system-map` passes after the edit. The generator reports drift and does not rewrite `apps/backend/docs/design.md`, so the module list was edited by hand, not generated.

### Rules

- Do not hand-edit the generated map (`docs/README.md`, `docs/coverage.md`). Regenerated with `npm run generate:system-map`.

## Verification

| Command                                                            | Result                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ls apps/backend/src/modules` (count of directories)               | 29 (activity, ai, assistant, audio, auth, bridge, characters, chengyu, exam-prep, foundations, goal-router, grammar, health, mnemonics, observability, phonetic-clusters, pivot, progression, quiz, radicals, readers, retrieval, review, speaking-guardrail, speech-scoring, study, telemetry, tone-gate, words) |
| `grep -c "from \"../modules/" apps/backend/src/nest/app.module.ts` | 27 direct feature-module imports; `PivotModule` is reached through the progression, readers, study and telemetry modules; `modules/retrieval` has no Nest module                                                                                                                                                  |
| `npm run generate:system-map`                                      | exit 0                                                                                                                                                                                                                                                                                                            |
| `npm run check:system-map`                                         | PASS: "docs/README.md + docs/coverage.md match sources"                                                                                                                                                                                                                                                           |
| `npm run check:doc-links`                                          | ok: 127 current, 127 baseline, 0 new, 0 stale                                                                                                                                                                                                                                                                     |
| `npx prettier --check` on the two design docs and this story       | run at the epic 47 commit; see that commit's report                                                                                                                                                                                                                                                               |

## Status

- Commits: the epic 47 close commit (`docs(epic-47): close epic 47 and record moved-out items`), which carries the telemetry feature design doc, the backend design doc correction and this story doc.
- Landed: the frontend telemetry design doc (route and guards, KPI contract, component set and states, display rules, export, edge cases, tests, open items). The backend design doc module tree now lists all 29 modules, the Modular Monolith count reads 29 and the root-module count reads 27.
- Not done / limitations: the backend design doc's per-module one-liners for the six added modules are short descriptions taken from each module's own file header, not a deeper audit. The telemetry backend module has no `docs/` folder; its design is covered by the backend design doc and this story, not by a separate file.
