---
purpose: "Story 32-6 — taxonomy-only member Zod schemas + fixtures: P6 conversation (conversation_turn lowConfidence/redirect T20 capture), guardrail pair, pinyin_reveal_logged, register_cta_shown; union parity test; no in-32 emitters"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 32-6: Taxonomy-Only Member Schemas & Fixtures

**Status:** completed

## Requirement

**As a** backend engineer, **I want** strict Zod schemas and fixtures for the taxonomy-only members
(P6 conversation incl. T20 capture tags, the guardrail pair, `pinyin_reveal_logged`,
`register_cta_shown`), **so that** Epics 37/40/43 validate against the same union when they emit and
nothing in 32 emits them.

### Acceptance criteria

- [x] Schemas added for `conversation_started`, `conversation_turn`, `topic_coverage`,
      `vocab_produced`, `speaking_session_logged`, `speaking_zero_output_flagged`,
      `pinyin_reveal_logged`, `register_cta_shown`; the discriminated union now covers all 13 members;
      parity test asserts Zod union keys == `ACTIVITY_EVENT_TYPES` both ways.
- [x] `conversation_turn` requires `lowConfidence: boolean` and `redirect: boolean` plus `sessionId`
      and `turnIndex` (int ≥ 0); a low-confidence sample and a redirect sample validate; no
      transcript/text field exists (unknown key rejected). _Verify: fixture tests._
- [x] Guardrail pair: `speaking_session_logged { minutes (0–1440), promptId? }`;
      `speaking_zero_output_flagged { consecutiveZeroWeeks (int ≥ 1) }`.
      `pinyin_reveal_logged { surface, itemId }`; `register_cta_shown { surface }` (OI-6 member, no
      route/emitter).
- [x] Fixtures for all 8 members under `apps/backend/src/modules/activity/__tests__/fixtures/`; every
      member accepts `experimentId`/`variant`; a scan asserts no production source outside the
      activity module names these 8 types (taxonomy-only in 32).

### Rules

- Taxonomy members + schemas only: no emitter, no route, no OpenAPI change (37, 40, 43 emit later
  through `ActivityService.record`).
- `conversation_turn` carries tags, never message text (T20 leg-1; no PII).
- `register_cta_shown` is the chosen past-tense `object.action` name for the OI-6 register CTA;
  `pinyin_reveal_logged` keeps its working name (no rename).
- Union stays strict: no unknown keys, no extra members.

## Verification

| Command                                                  | Result                     |
| -------------------------------------------------------- | -------------------------- |
| `cd apps/backend && npx vitest run src/modules/activity` | 11 files, 104 tests passed |
| `npm run typecheck --workspace=@mandarin/backend`        | passed (exit 0)            |
| `npm run lint --workspace=@mandarin/backend`             | passed (exit 0)            |
| `npm run check:module-boundaries`                        | passed (exit 0)            |

## Status

- Commits: `feat(story-32-6): add taxonomy-only activity event schemas`
- Implementation:
  - `activity-event.schema.ts`: strict `.strict()` payload + event schemas for the 8 taxonomy-only
    members (`conversation_started`, `conversation_turn`, `topic_coverage`, `vocab_produced`,
    `speaking_session_logged`, `speaking_zero_output_flagged`, `pinyin_reveal_logged`,
    `register_cta_shown`); discriminated union extended to all 13 members; compile-time contract
    checks assert every inferred payload matches its `packages/shared-types` type and the union
    matches `ActivityEventInput`.
  - Fixtures in `__tests__/fixtures/taxonomy-only.fixtures.ts` (typed `ActivityEventInput`), incl.
    T20 leg-1 low-confidence and redirect `conversation_turn` samples.
  - `__tests__/activity-event-taxonomy-only.test.ts`: 13-member union parity both ways, fixture
    validation, `experimentId`/`variant` on all 8, strict `conversation_turn` tags (no
    transcript/text), bounds (minutes 0–1440, `consecutiveZeroWeeks` ≥ 1, empty strings), recursive
    PII rejection and a production-source scan proving no file outside the activity module names
    the 8 taxonomy-only types.
- Not done / limitations: emitters are Epics 37 (`speaking_*`), 40 (`pinyin_reveal_logged`), 43 (P6).
