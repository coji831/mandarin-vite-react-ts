---
purpose: "Story 43-06 — Emit the four P6 conversation activity events and capture T20 conversation samples"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 43-06: Activity events and T20 sample capture

**Status:** completed

## Requirement

**As a** product owner, **I want** each conversation to leave the activity and sample records that RAG-1 needs, **so that** the FV14 decision can be measured.

The four P6 events come from Epic 32's `ActivityEvent` union: `conversation_started`, `conversation_turn`, `topic_coverage`, `vocab_produced`. T20 leg-1 sample capture follows Epic 32.

### Acceptance criteria

- [x] Each of the four events is emitted at its point in the turn; verify with a test that reads the activity log.
- [x] A T20 conversation sample is captured per turn; verify with a test.
- [x] The T20 sample store is named once confirmed. It is unconfirmed beyond the tags (`docs/planning/epics/epic-32.md:80`, README open question 2).

### Rules

- Emits only the Epic 32 union. No new event type is declared here.

### Implementation decisions

- **Open question 2 (T20 store), answered:** no conversation-sample store exists beyond the tags. Searched
  `apps/backend/prisma/schema.prisma`, `apps/backend/src`, `packages/` and `docs/planning/` + `docs/epics/` for
  conversation-sample, T20 and sample-store references: the only hits are the `conversation_turn` tags in the
  Epic 32 schema, fixtures and tests. The sample is captured as the `conversation_turn` tags only. The store is
  out of scope; no table and no migration were added.
- **Emitter:** `apps/backend/src/modules/assistant/services/assistant-activity.ts`, a sibling of the Epic 32
  `ActivityService.record` call pattern (goal-router, quiz, auth). Injected through `AssistantModule`
  (`ActivityModule` import, `ActivityService` factory input).
- **`conversation_started`:** emitted on the first turn of a session, when the retained session memory is empty.
- **`conversation_turn`:** emitted once per completed turn, with `turnIndex` (user messages already retained) and
  the tags. `lowConfidence` is true unless a tool returned a confident retrieval hit this turn; `redirect` is
  always false in v1, because the assistant has no redirect path.
- **`topic_coverage` / `vocab_produced`:** emitted for confident retrieval hits this turn (grammar hit ->
  `topicId`, word hit -> `vocabId`), once per identifier. They record content the assistant surfaced, not learner
  production, which is not detected in v1.
- **Guests:** no events. A guest has no `userId`, and Epic 32 records registered users only (T12).
- **Fail-open:** every write is wrapped in the emitter. A throwing writer is logged and the turn still ends with
  `done`. No payload carries message or reply text; the Epic 32 schema rejects text keys.

## Verification

| Command                                                   | Result                                                                                                                                      |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run format:check` (row 1)                            | pass: all matched files use Prettier code style                                                                                             |
| `npm run lint` (row 2)                                    | pass: 0 errors, 30 warnings (same count as 43-05)                                                                                           |
| `npm run build` (row 4)                                   | pass: frontend build and shared-utils `tsc` build complete                                                                                  |
| `npm run typecheck --workspace=@mandarin/backend` (row 4) | pass: `tsc --noEmit` clean                                                                                                                  |
| `npx vitest run src/modules/assistant` (row 5)            | pass: 17 files, 229 tests (includes `assistant-activity.test.ts`, 16 cases across the four events, tags, guest skip, fail-open and no-text) |
| `npm test` (row 5)                                        | pass: changed-scope run across the three vitest projects (101, 100 and 82 tests)                                                            |
| `npm run check:commit-message` (row 21)                   | run at commit                                                                                                                               |

`npm run test:full --workspace=@mandarin/backend` (row 6, fold fix): pass, 263 files and 2758 tests, including the taxonomy-only emitter scan.

Fold fix (taxonomy-only emitter scan): the four P6 type names are built by typed constructors in the activity module (`conversationActivityEvents`), so the assistant emitter names no taxonomy-only type literal and writes nothing outside `ActivityService.record`.

## Status

- Commits: one, for this story (the SHA is derived by `npm run epic:close`).
- Summary: the assistant turn emits `conversation_started`, `conversation_turn` (with the T20 leg-1 tags),
  `topic_coverage` and `vocab_produced` through the Epic 32 `ActivityService` for registered callers, fail-open,
  with no transcript text; no T20 sample store exists, so the tags are the sample.
- Not done / limitations:
  - Guest turns are not sampled or emitted (Epic 32 records registered users only).
  - `redirect` is always false in v1; there is no redirect path to measure.
  - `turnIndex` counts user messages in the retained memory window (20 messages), so it saturates in long sessions.
  - Only completed turns are sampled; a model failure writes no `conversation_turn`.
  - `conversation_started` is re-emitted if the memory read fails open to an empty history.
  - `topic_coverage` and `vocab_produced` reflect retrieved content, not learner production.
