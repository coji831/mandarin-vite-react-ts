---
purpose: "Story 40-3 — Typing verify endpoint for Pinyin-IME drills (backend)"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 40-3: Typing verify endpoint

**Status:** planned

## Requirement

**As a** learner drilling Pinyin input, **I want** my chosen character checked against the item, **so that** a wrong candidate is recorded against digital recognition.

The endpoint is the only server write the IME drill (Story 40-7) makes.

### Acceptance criteria

- [ ] `POST /v1/study/typing/verify` accepts `{ itemId, candidate }` and returns `{ is_correct }`, with an OpenAPI entry.
- [ ] The route is added to `ROUTE_PATTERNS` as `studyTypingVerify` in the same commit (it is absent today).
- [ ] A correct and a wrong candidate each write through the existing SRS path for `skillDimension = 'digital_recognition'`, in one `prisma.$transaction`.
- [ ] No new per-row columns are added.

### Rules

- Storage finding at planning (2026-12-20): `digital_recognition` is a `skillDimension` value (`packages/shared-constants/src/srs.js:16`, `DIGITAL_RECOGNITION`). `SrsCardState` is unique on `userId, itemType, itemId, skillDimension`, so the row already exists per dimension.
- The binding text's BR pre-answer names `UserItemState`, `digital_recognition_status` and `digital_recognition_srs_due_at`. None exists in `schema.prisma`; the plan does not use them.
- At story start, confirm how a wrong candidate is recorded (an `SrsCardState` update or a `ReviewLog` row) and write the finding into this doc before the change.

## Verification

| Command                            | Result            |
| ---------------------------------- | ----------------- |
| `npm run test` (apps/backend)      | not run (planned) |
| `npm run typecheck` (apps/backend) | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: none recorded.
