---
purpose: "Story 36-6 — widened scope from 27/28: writing-list transcription, stroke check, manifest defect, deferral record"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 36-6: Widened Scope from Epics 27 and 28

**Status:** completed

## Requirement

**As a** maintainer, **I want** the writing-list, stroke-resolution and manifest carry-forwards closed or recorded, **so that** no inherited item is silently dropped.

### Acceptance criteria

- [x] Syllabus writing-list transcription attempted; if the owner's source PDF is not attached, the derived 100 ships and the shortfall is recorded (27-7 AC1/AC4).
- [x] Stroke-resolution check run network-capable against the `hanzi-writer-data` CDN; outcome recorded (27-7 AC3).
- [x] `verify-pipeline.ts` `entries: 0` defect for object-rooted phase-2 files fixed; `content/seed/manifest.json` per-file `{entries, sha256}` regenerated (S-16).
- [x] 1,100 writing characters above L2 recorded in the content-plan deferral register, not authored (28-4 AC5).

### Rules

- Counts are measured at close, never carried forward.

## Verification

Measured 2026-12-19.

| Command                                                                       | Result                                                                                                                                                      |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx tsx scripts/verify/verify-pipeline.ts --checksum` (apps/backend)         | manifest regenerated; 0 files with `entries: 0`; character-tags 100, grammar-patterns 153, word-tags 200, quiz-formats 40, characters 103,006, words 10,943 |
| `npx tsx scripts/verify/verify-pipeline.ts --phase1 --phase2` (apps/backend)  | PASS 38/38, FAIL 0                                                                                                                                          |
| Stroke-resolution script over the 100 `isHskHandwritingSubset` ids vs the CDN | 100 of 100 resolved with non-empty strokes (`hanzi-writer-data@2.0.1`)                                                                                      |
| `npm run typecheck`                                                           | pass (backend, shared-utils)                                                                                                                                |
| `npx tsx scripts/verify/verify-seed-counts.ts`                                | manifest-entry rows all match; 2 live-DB rows differ (User 12 vs 2, GrammarPattern 16 vs 148), a local DB state, unrelated to this story and not a gate     |

## Status

- Commits: `chore(epic-36): widened scope records and manifest checksum`
- Writing-list transcription (27-7 AC1/AC4): the owner's 2025 syllabus PDF is not in the repo, so nothing was transcribed. The derived 100 (L1-2 by `frequencyRank`) ships unchanged. Shortfall: the syllabus writing list has 1,200 entries (0 at L1, 100 at L2); the real list is not reconciled against the derived set. No rows were invented. Closes when the owner attaches the PDF or an approved transcription.
- Stroke-resolution check (27-7 AC3): ran network-capable against the `hanzi-writer-data` CDN; all 100 subset characters resolve.
- Checksum defect (S-16): `verify-pipeline.ts` already counts object-rooted phase-2 files through `countManifestEntries` (introduced in 684b9b8a); no generator code change was needed. The manifest was regenerated with the repo script and contains no `entries: 0`; only `generatedAt` and the measured counts above are current.
- 1,100 writing characters above L2 (28-4 AC5): recorded as "not v1" in the content-plan deferral register (EXP-01 row of `docs/planning/epics-25-49.md`, HSK 3-4 slice). Nothing authored.
- Not done / limitations: the transcription (see above).
