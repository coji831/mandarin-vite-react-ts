---
purpose: "Story 35-16 — verification artifact, Tier 1 + Tier 2 gates, AC ticks and epic close"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-16: Verification Artifact & Close

**Status:** planned

## Requirement

**As a** documentation specialist, **I want** the close evidence pack and gates recorded, **so that**
Epic 35 closes with every AC traced to evidence.

The artifact follows the epic-34 precedent (`docs/epics/epic-34/verification-artifact-34-12.md`); the
epic closes without Epic 38 (S-01 ownership split).

### Acceptance criteria

- [ ] `docs/epics/epic-35/verification-artifact-35-16.md` records the band property test, the
      non-subset rejection, the mastery-seam contract test, all review queues non-empty, the
      LoopPreview both-loops fixture evidence and the grammar count. _Verify: artifact file + links_
      resolve.
- [ ] Tier 1 + Tier 2 gate results are recorded in the pack README Verification table. _Verify: gate
      commands run and recorded._
- [ ] `npm run epic:close -- --check --epic 35` is clean and the README ACs are ticked. _Verify:
      close command._

### Rules

- Verification artifacts and docs only — no production code.
- Bump `last-verified` in the same commit as content edits; flip
  `docs/planning/epics/epic-35.md` `epic-status: completed` at close (the pack commit leaves it
  `planned`).
- Re-derive every name, count and endpoint from code before writing; never copy from an older doc.
- Verification artifacts live in the epic pack as `verification-artifact-35-16.md`.

## Verification

| Command                                   | Result                    |
| ----------------------------------------- | ------------------------- |
| `npm test`                                | pending — filled at close |
| `npm run test:full`                       | pending — filled at close |
| `npm run check:doc-links`                 | pending — filled at close |
| `npm run epic:close -- --check --epic 35` | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: close evidence only; no implementation scope.
