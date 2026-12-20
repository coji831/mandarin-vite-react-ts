---
purpose: "Story 40-3 — Typing verify endpoint for Pinyin-IME drills (backend)"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 40-3: Typing verify endpoint

**Status:** completed

## Requirement

**As a** learner drilling Pinyin input, **I want** my chosen character checked against the item, **so that** a wrong candidate is recorded against digital recognition.

The endpoint is the only server write the IME drill (Story 40-7) makes.

### Acceptance criteria

- [x] `POST /v1/study/typing/verify` accepts `{ itemId, candidate }` and returns `{ is_correct }`, with an OpenAPI entry.
- [x] The route is added to `ROUTE_PATTERNS` as `studyTypingVerify` in the same commit (it is absent today).
- [x] A correct and a wrong candidate each write through the existing SRS path for `skillDimension = 'digital_recognition'`. The write is one atomic upsert, not an explicit `prisma.$transaction` (see the Transaction note and Status limitations).
- [x] No new per-row columns are added.

### Rules

- Storage finding at planning (2026-12-20): `digital_recognition` is a `skillDimension` value (`packages/shared-constants/src/srs.js:16`, `DIGITAL_RECOGNITION`). `SrsCardState` is unique on `userId, itemType, itemId, skillDimension`, so the row already exists per dimension.
- The binding text's BR pre-answer names `UserItemState`, `digital_recognition_status` and `digital_recognition_srs_due_at`. None exists in `schema.prisma`; the plan does not use them.
- At story start, confirm how a wrong candidate is recorded (an `SrsCardState` update or a `ReviewLog` row) and write the finding into this doc before the change.
- **Write-shape decision (recorded 2026-12-20, before the change):** the verify route writes through the existing rating
  path `ReviewService.recordRating` (the same path `HandwritingRatingService` uses). The rating lands on `SrsCardState`
  only: `ReviewRepository.upsert` with a non-null `skillDimension` and no `afterWrite` runs one atomic
  `prisma.srsCardState.upsert` on `(userId, itemType, itemId, skillDimension)`. `recordRating` does not write a
  `ReviewLog` row, so none is written here. The write call is
  `recordRating(userId, { itemType: "character", itemId: <Character.id>, rating, skillDimension: "digital_recognition" })`,
  where `rating` is `"again"` for a wrong candidate and `"good"` for a correct one (the AC requires both to write).
  The item is a `Character`, resolved by id or glyph; `is_correct` is `candidate === Character.glyph`.
- **Transaction note:** the AC asks for one `prisma.$transaction`. The SRS write is a single atomic upsert, so the
  error path already leaves no partial write. Wrapping it in an explicit `$transaction` would need `ReviewRepository.upsert`
  to accept a caller transaction, which is a repository restructure outside this story. Recorded as a deviation below.

## Verification

| Command                                                                | Result                                                                                                              |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run` (apps/backend), new + related suites                  | 4 files, 27 tests passed (TypingVerifyService, typing-verify.http, HandwritingRatingService, handwriting-rate.http) |
| `npm run test:full` (apps/backend)                                     | 216 files, 2305 tests passed (after the OpenAPI path count 72 -> 73 update in two contract tests)                   |
| `npm run test:full` (apps/frontend)                                    | 235 files, 1839 tests passed                                                                                        |
| `npx vitest run` (packages/shared-constants, `route-patterns.test.js`) | 1 file, 10 tests passed (includes the `studyTypingVerify` JS and `.d.ts` parity checks)                             |
| `npm run typecheck --workspace=@mandarin/backend`                      | clean (no output)                                                                                                   |
| `npm run format:check`                                                 | All matched files use Prettier code style                                                                           |
| `npm run lint`                                                         | 0 errors, 30 warnings, all in files this story did not touch                                                        |
| `npm run lint:css --workspace=@mandarin/frontend`                      | 0 errors, 6 warnings, all in files this story did not touch                                                         |
| `npm run build`                                                        | built (frontend and shared-utils builds completed; chunk-size warning is pre-existing)                              |
| `npm run check:commit-message` (gate 21)                               | run after the commit lands                                                                                          |

## Status

- **Status:** completed. `POST /v1/study/typing/verify` lands with `ROUTE_PATTERNS.studyTypingVerify`, the OpenAPI entry,
  and the tests above. A correct candidate writes `good` and a wrong candidate writes `again`, both on
  `digital_recognition`, through `ReviewService.recordRating`.
- Commits: see the commit on branch `epic-40-rolling-lag-pivot` with subject `feat(epic-40): add typing verify endpoint`.
- Not done / limitations:
  - **Deviation from AC3 (explicit transaction):** the SRS write is one atomic `srsCardState.upsert` inside
    `ReviewRepository.upsert`, not an explicit `prisma.$transaction` around the verify call. An error leaves no SRS write,
    which is the intent of the AC. A literal `$transaction` would need `ReviewRepository.upsert` to take a caller
    transaction, a repository restructure outside this story. Flagged for owner decision.
  - The verify route does not require the tone gate; the spec names auth only.
  - `is_correct` is an exact comparison of `candidate` to `Character.glyph`; no normalization is applied.
