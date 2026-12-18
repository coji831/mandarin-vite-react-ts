---
purpose: "Story 34-6 — rewire mnemonics, quiz feedback and passage generation through IAIGateway, prompts and IAIQuota; remove the readers local daily cap (50% pause point)"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 34-6: Rewire the Three Existing Seams

**Status:** completed

**50 % pause point — story index 6 of 12:** demo after this story — every AI call through
`IAIGateway`, logged with tokens/cost/fallback, per-user budget enforced, second feature sees first's
spend.

## Requirement

**As a** registered learner, **I want** mnemonics, quiz feedback and passage generation to behave
exactly as today while running through the gateway, prompts and the shared quota, **so that** every
AI call is logged and counted and no feature keeps its own daily cap.

Existing response shapes are preserved (D2, D15).

### Acceptance criteria

- [x] `MnemonicsService.generateAIStory` → `resolvePrompt("mnemonic_story")` + `IAIGateway.generate` + `IAIQuota.consume({ feature: "mnemonics", userId })`; a cache hit (`mnemonic:<glyph>`) → no
      consume, no gateway call. _Verify: updated unit tests (fake gateway + fake quota)._
- [x] `QuizNestController.generateFeedback` → `quiz_feedback` prompt + gateway + quota with
      `timeoutMs: 5000`. _Verify: updated unit tests + controller 429 test._
- [x] `ReadersService.generatePassage` → `IAIQuota.consume({ feature: "passage", userId })` replaces
      `MAX_DAILY_GENERATIONS` (removed from `checkRateLimits`); `MAX_USER_PASSAGES = 5` stays as the
      storage cap with its existing 429 mapping; `PassageGenerationService` → `IAIGateway.generate`
      with the `passage_generation` prompt. _Verify: updated readers tests, `readers-parity` green._
- [x] Quota denial → 429 `QUOTA_EXHAUSTED`; `ok:false` with `fallbackText` → 200 with the same
      fallback string as today (mnemonics / quiz-feedback); `ok:false` without fallback → 502
      `GENERATION_ERROR` (passage); validation errors stay 400 `VALIDATION_ERROR`.
      _Verify: controller tests._
- [x] `apps/backend/tests/integration/ai/two-feature-budget.test.ts`: a mnemonics call writes
      `aicall:<userId>:<date>` tokens via the writer, then a passage consume sees the reduced budget;
      the test uses the memory counter store and `describe.skipIf(!db.available)`. _Verify:
      two-feature test._
- [x] A test asserts the three seams no longer reference `GeminiService`. _Verify: seam-import test
      (inverts the 34-4 assertion); `route-parity` green._

### Rules

- No epic-local AI cap remains in the three seams; the gateway is the only provider caller and
  `IAIQuota` the only daily gate.
- The three routes stay `RequireAuthGuard` (not opened to guests in 34); no new route, no OpenAPI
  change beyond what 34-4 added.
- `MAX_USER_PASSAGES = 5` is a storage cap, not an AI-generation cap — kept.

## Verification

| Command                                                                                                                                                                                 | Result                                                                                             |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `cd apps/backend && npx vitest run src/modules/ai src/modules/mnemonics src/modules/quiz src/modules/readers`                                                                           | Pass — 34 files / 357 tests                                                                        |
| `npm run test:full`                                                                                                                                                                     | Pass — backend 150 files / 1557 tests, frontend 189 files / 1451 tests                             |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                                                       | Pass — 0 errors                                                                                    |
| `npm run check:module-boundaries`                                                                                                                                                       | Pass — 0 violations, naming guard clean                                                            |
| `npm run lint`                                                                                                                                                                          | Pass — 0 errors (30 pre-existing frontend warnings)                                                |
| `npm run build`                                                                                                                                                                         | Pass — all workspaces built                                                                        |
| `npm run format:check:changed`                                                                                                                                                          | Pass — 24 checked, every changed file formatted                                                    |
| `cd apps/backend && npx vitest run --config vitest.integration.config.ts tests/integration/ai/two-feature-budget.test.ts`                                                               | Pass — 1 test (mnemonics writer → `aicall:` tokens → passage consume sees reduced budget / denies) |
| `cd apps/backend && npx vitest run --config vitest.integration.config.ts tests/integration/nest/readers-parity.test.ts`                                                                 | Pass — 29 tests                                                                                    |
| `cd apps/backend && npx vitest run --config vitest.integration.config.ts tests/integration/nest/quiz-progression-parity.test.ts tests/integration/nest/route-parity.test.ts`            | Pass — 71 tests                                                                                    |
| `cd apps/backend && npx vitest run --config vitest.integration.config.ts tests/integration/nest/characters-mnemonics-parity.test.ts tests/integration/nest/audio-health-parity.test.ts` | Pass — 38 tests                                                                                    |

## Status

- Commits: `MnemonicsService` → `IAIQuota.consume(mnemonics)` + `resolvePrompt("mnemonic_story")` +
  `IAIGateway.generate` (cache hit short-circuit; fallback text on `ok:false`; 429 rethrow);
  `QuizNestController.generateFeedback` → `quiz_feedback` prompt + gateway (`timeoutMs 5000`) +
  quota (429 `QUOTA_EXHAUSTED`, 200 fallback text); `ReadersService` → `IAIQuota.consume(passage)`
  replaces `MAX_DAILY_GENERATIONS`, `MAX_USER_PASSAGES = 5` storage cap kept; `PassageGenerationService`
  → gateway + `passage_generation` prompt (502 on `ok:false`); `AiModule` imported by mnemonics/quiz/
  readers modules; `modules/ai/index.ts` public barrel; seam-import test inverted; two-feature
  integration test; updated unit tests + parity mocks.
- Deviations: `generateMnemonic` now also checks the `mnemonic:<glyph>` cache before consuming quota
  (AC cache-hit semantics); the quiz feedback handler adds a defense-in-depth 401 when `req.userId`
  is missing; `PassageGenerationService.generatePassage` takes `{ topic, hskLevel, userId }`;
  integration parity harnesses mock `GeminiClient.generateContent` + `DEFAULT_FALLBACK` (the
  prompts import `DEFAULT_FALLBACK`); the Activity taxonomy-only source scan lists
  `modules/ai/types/ai-tasks.ts` as a reviewed non-emitter (AI task name `conversation_turn`
  collides with an ActivityEvent name) and the optional-auth coverage table line references were
  re-pointed after the service edits.
- Not done / limitations: the three registered seams only; TTS quota is 34-7, the breaker trip is
  34-8, cost surface is 34-10.
