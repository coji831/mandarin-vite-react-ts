---
purpose: "Story 34-6 — rewire mnemonics, quiz feedback and passage generation through IAIGateway, prompts and IAIQuota; remove the readers local daily cap (50% pause point)"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 34-6: Rewire the Three Existing Seams

**Status:** planned

**50 % pause point — story index 6 of 12:** demo after this story — every AI call through
`IAIGateway`, logged with tokens/cost/fallback, per-user budget enforced, second feature sees first's
spend.

## Requirement

**As a** registered learner, **I want** mnemonics, quiz feedback and passage generation to behave
exactly as today while running through the gateway, prompts and the shared quota, **so that** every
AI call is logged and counted and no feature keeps its own daily cap.

Existing response shapes are preserved (D2, D15).

### Acceptance criteria

- [ ] `MnemonicsService.generateAIStory` → `resolvePrompt("mnemonic_story")` + `IAIGateway.generate` + `IAIQuota.consume({ feature: "mnemonics", userId })`; a cache hit (`mnemonic:<glyph>`) → no
      consume, no gateway call. _Verify: updated unit tests (fake gateway + fake quota)._
- [ ] `QuizNestController.generateFeedback` → `quiz_feedback` prompt + gateway + quota with
      `timeoutMs: 5000`. _Verify: updated unit tests + controller 429 test._
- [ ] `ReadersService.generatePassage` → `IAIQuota.consume({ feature: "passage", userId })` replaces
      `MAX_DAILY_GENERATIONS` (removed from `checkRateLimits`); `MAX_USER_PASSAGES = 5` stays as the
      storage cap with its existing 429 mapping; `PassageGenerationService` → `IAIGateway.generate`
      with the `passage_generation` prompt. _Verify: updated readers tests, `readers-parity` green._
- [ ] Quota denial → 429 `QUOTA_EXHAUSTED`; `ok:false` with `fallbackText` → 200 with the same
      fallback string as today (mnemonics / quiz-feedback); `ok:false` without fallback → 502
      `GENERATION_ERROR` (passage); validation errors stay 400 `VALIDATION_ERROR`.
      _Verify: controller tests._
- [ ] `apps/backend/tests/integration/ai/two-feature-budget.test.ts`: a mnemonics call writes
      `aicall:<userId>:<date>` tokens via the writer, then a passage consume sees the reduced budget;
      the test uses the memory counter store and `describe.skipIf(!db.available)`. _Verify:
      two-feature test._
- [ ] A test asserts the three seams no longer reference `GeminiService`. _Verify: seam-import test
      (inverts the 34-4 assertion); `route-parity` green._

### Rules

- No epic-local AI cap remains in the three seams; the gateway is the only provider caller and
  `IAIQuota` the only daily gate.
- The three routes stay `RequireAuthGuard` (not opened to guests in 34); no new route, no OpenAPI
  change beyond what 34-4 added.
- `MAX_USER_PASSAGES = 5` is a storage cap, not an AI-generation cap — kept.

## Verification

| Command                                                                                                       | Result       |
| ------------------------------------------------------------------------------------------------------------- | ------------ |
| `cd apps/backend && npx vitest run src/modules/ai src/modules/mnemonics src/modules/quiz src/modules/readers` | TBD at close |
| `npm run test:full`                                                                                           | TBD at close |
| `npm run typecheck --workspace=@mandarin/backend`                                                             | TBD at close |
| `npm run check:module-boundaries`                                                                             | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: the three registered seams only; TTS quota is 34-7, the breaker trip is
  34-8, cost surface is 34-10.
