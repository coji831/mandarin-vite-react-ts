---
purpose: "Story 46-4 - mock exam assembly by exam part and deterministic scoring (epic 46 AC1, AC2 of the pack)"
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 46-4: Mock exams by part with deterministic scoring (BE)

**Status:** planned

## Requirement

**As a** learner (guest or registered), **I want** to start a mock exam for one HSK level and one exam part and have it scored, **so that** I can practise each part independently.

Reads the level and syllabus from `PhaseGate.syllabusPreference` (`"2025"` only) via the progression module and the authored HSK 1-2 dataset; no LLM. Binds epic AC1 (data) and AC2 (BE, scoring).

### Acceptance criteria

- [ ] A mock is assembled per `{level, part}` from authored items only; a part with no authored items is not offered (listening plus reading for HSK 1-2). Verify: unit test on assembly.
- [ ] Assembly is deterministic for a seed; scoring is a pure function of answers (correct / total, scaled), same input same score. Verify: unit test.
- [ ] Level labels and counts come from the 2025 count series (`hsk-word-counts.js`), no 2021-draft label. Verify: fixture test (the S-16 measured counts become locked fixtures, no manifest edit).
- [ ] New `ROUTE_PATTERNS` entries for start and submit, `{success, data}` envelope, OpenAPI contract test; guest allowed, nothing persisted here. Verify: contract test.

### Rules

- Timer length is data on the mock: per-part published time, else 1 minute per item (owner default).
- Guest: free and deterministic, no vendor call. Empty part: 404-style empty state, not an error.
- Names a module only under `apps/backend/src/modules/` (new `exam-prep` folder is created by this story).

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm test` (Tier 1) | pending |

## Status

- Commits: none yet.
- Not done / limitations: not started.
