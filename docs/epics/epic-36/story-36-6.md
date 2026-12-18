---
purpose: "Story 36-6 — widened scope from 27/28: writing-list transcription, stroke check, manifest defect, deferral record"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 36-6: Widened Scope from Epics 27 and 28

**Status:** planned

## Requirement

**As a** maintainer, **I want** the writing-list, stroke-resolution and manifest carry-forwards closed or recorded, **so that** no inherited item is silently dropped.

### Acceptance criteria

- [ ] Syllabus writing-list transcription attempted; if the owner's source PDF is not attached, the derived 100 ships and the shortfall is recorded (27-7 AC1/AC4).
- [ ] Stroke-resolution check run network-capable against the `hanzi-writer-data` CDN; outcome recorded (27-7 AC3).
- [ ] `verify-pipeline.ts` `entries: 0` defect for object-rooted phase-2 files fixed; `content/seed/manifest.json` per-file `{entries, sha256}` regenerated (S-16).
- [ ] 1,100 writing characters above L2 recorded in the content-plan deferral register, not authored (28-4 AC5).

### Rules

- Counts are measured at close, never carried forward.

## Verification

| Command                   | Result  |
| ------------------------- | ------- |
| `npm run verify:pipeline` | pending |

## Status

- Commits: pending
- Not done / limitations: transcription depends on the owner's source; see the README deferrals.
