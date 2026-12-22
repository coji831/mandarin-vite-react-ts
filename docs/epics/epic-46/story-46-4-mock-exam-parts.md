---
purpose: "Story 46-4 - mock exam assembly by exam part and deterministic scoring (epic 46 AC1, AC2 of the pack)"
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 46-4: Mock exams by part with deterministic scoring (BE)

**Status:** completed

## Requirement

**As a** learner (guest or registered), **I want** to start a mock exam for one HSK level and one exam part and have it scored, **so that** I can practise each part independently.

Reads the level and syllabus from `PhaseGate.syllabusPreference` (`"2025"` only) via the progression module and the authored HSK 1-2 dataset; no LLM. Binds epic AC1 (data) and AC2 (BE, scoring).

### Acceptance criteria

- [x] A mock is assembled per `{level, part}` from authored items only; a part with no authored items is not offered (listening plus reading for HSK 1-2). Verify: unit test on assembly.
- [x] Assembly is deterministic for a seed; scoring is a pure function of answers (correct / total, scaled), same input same score. Verify: unit test.
- [x] Level labels and counts come from the 2025 count series (`hsk-word-counts.js`), no 2021-draft label. Verify: fixture test (the S-16 measured counts become locked fixtures, no manifest edit).
- [x] New `ROUTE_PATTERNS` entries for start and submit, `{success, data}` envelope, OpenAPI contract test; guest allowed, nothing persisted here. Verify: contract test.

### Rules

- Timer length is data on the mock: per-part published time, else 1 minute per item (owner default).
- Guest: free and deterministic, no vendor call. Empty part: 404-style empty state, not an error.
- Names a module only under `apps/backend/src/modules/` (new `exam-prep` folder is created by this story).

## Verification

| Command                                                                                                                                                              | Result         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `npx vitest run src/modules/exam-prep` (apps/backend; assembly, scoring, service, controller, DI, counts fixtures, OpenAPI contract)                                 | pass           |
| `npx vitest run src/modules/assistant src/nest` (apps/backend; assistant suite plus the OptionalAuthGuard inventory)                                                 | pass           |
| `npm run test:full` (route change)                                                                                                                                   | pass           |
| `npm run format:check` (gate 1)                                                                                                                                      | pass           |
| `npm run lint` (gate 2)                                                                                                                                              | pass, 0 errors |
| `npm run lint:css --workspace=@mandarin/frontend` (gate 3)                                                                                                           | pass, 0 errors |
| `npm run build` (gate 4)                                                                                                                                             | pass           |
| `npm test` (gate 5)                                                                                                                                                  | pass           |
| `npm run check:commit-message` (gate 21)                                                                                                                             | pass           |
| `npx vitest run src/nest` (apps/backend; exam-prep limiter config, 429 after the cap, mounted on mocks/start, mocks/submit, predictions, summaries and not attempts) | pass           |

## Status

- Commits: one (`feat(epic-46): add mock exams by part with deterministic scoring`).
- Landed: `apps/backend/src/modules/exam-prep/` (assembly, scoring, service, controller, module), `examPrepMockStart` and `examPrepMockSubmit` in `ROUTE_PATTERNS` and `index.d.ts`, the OpenAPI paths and schemas, locked count fixtures.
- Not done / limitations: parts are listening and reading only, both built from authored HSK word rows (reading: word to meaning, listening: audio text via `POST /v1/tts` to pinyin); no per-part published time is authored, so the timer is 1 minute per item; the syllabus is the 2025 series for every learner (the only selectable `syllabusPreference`), so no `PhaseGate` read is made; no route lists available parts, an empty part answers 404.
