---
purpose: "Story 34-4 — GeminiClient.generateContent with usageMetadata parsing (P7), GeminiProvider, IAIGateway routing/fallback/Zod and the prompt registry"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 34-4: `IAIGateway`, `usageMetadata` & Prompt Registry

**Status:** completed

## Requirement

**As a** backend engineer, **I want** all AI generation to flow through one gateway that routes by
task, falls back across providers, validates structured output and records usage, **so that** no
provider is called directly and every call can be logged with cost.

The gateway never throws for provider failure (D1, D2, D4, D5).

### Acceptance criteria

- [x] `apps/backend/src/shared/infrastructure/external/GeminiClient.ts` gains `generateContent` →
      `{ text, finishReason, usage: { inputTokens, outputTokens, totalTokens }, model }` with
      `usageMetadata` parsed (`inputTokens = promptTokenCount ?? 0`; `outputTokens = (candidatesTokenCount ?? 0) + (thoughtsTokenCount ?? 0)`; missing → zeros) and accepts
      `responseMimeType`, `maxTokens`, `temperature`, `timeoutMs`; `generateText` stays a thin wrapper
      for `healthCheck`. _Verify: fixture test incl. `thoughtsTokenCount` and absent `usageMetadata`._
- [x] `GeminiProvider` adapter + `AIGateway implements IAIGateway` under `modules/ai/gateway/`:
      reads `ai.routing.taskProviders` + `ai.routing.providers`, walks the provider chain on provider
      error / timeout / empty candidates / schema-invalid output (fence stripping, parse,
      `prompt.schema.safeParse`), writes exactly **one** `AICallLog` row via `AICallLogWriter`, returns
      `AIGenerateResult`. _Verify: gateway unit tests with fake providers (routing table, fallback on
      error/timeout/schema-invalid, one writer call per `generate`, result fields)._
- [x] `apps/backend/src/prompts/`: `index.ts` registry + `definePrompt` + `ResolvedPrompt<T>`, and
      `mnemonic-story/v1.ts` (`{ text: string }`, `maxTokens 300`, `temperature 0.8`, `fallbackText`
      = the current fallback string), `quiz-feedback/v1.ts` (`{ text: string }`, `timeoutMs 5000`),
      `passage-generation/v1.ts` (`{ sentences: { index: int ≥ 0, text: string ≥ 1 }[] }`,
      `maxTokens 1024`, `timeoutMs 30000`). _Verify: prompts tests (registry resolution, schema
      valid/invalid, build output, `fallbackText`)._
- [x] `GEMINI_QUALITY_MODEL` (default `models/gemini-3.1-pro`) in `.env.example` +
      `shared/config/index.ts` (`config.gemini.qualityModel`). _Verify: config test._
- [x] The three existing seams still reference `GeminiService` until 34-6 — asserted by a seam-import
      test (inverted in 34-6). _Verify: seam-import test._

### Rules

- The deterministic fallback text equals today's `GeminiService` `DEFAULT_FALLBACK` for mnemonics /
  quiz-feedback; passage generation has no fallback text (`null` → controller keeps its 502
  `GENERATION_ERROR`).
- Prompt text is never written to the application/structured log; `promptId` + `promptVersion` are
  logged (and on the row), and `promptText`/`responseText` live only in the 6-month scrubbed payload
  tier of `AICallLog` (D3, D10). A prompt text or schema change is a new `vN+1.ts` file + the
  registry pointer (old files stay).
- No `responseSchema` JSON-Schema sent to Gemini in v1 (no `zod-to-json-schema` dependency); no
  `zod` dependency change.
- `GeminiService` stays for `GeminiHealthMonitor` only; DI tokens are `AI_GATEWAY` / `AI_QUOTA`
  (string tokens, `useFactory` providers).

## Verification

| Command                                                        | Result                                                                            |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `cd apps/backend && npx vitest run src/modules/ai src/prompts` | Pass — 13 files / 100 tests (plus external + config suites: 21 files / 169 tests) |
| `npm run typecheck --workspace=@mandarin/backend`              | Pass — 0 errors                                                                   |
| `npm run build`                                                | Pass — backend + frontend + shared-utils workspaces built                         |
| `npm run check:module-boundaries`                              | Pass — 0 violations, naming guard clean                                           |
| `npm run lint --workspace=@mandarin/backend`                   | Pass — 0 errors                                                                   |
| `npm run format:check:changed`                                 | Pass — 19 checked, every changed file formatted                                   |

## Status

- Commits: `GeminiClient.generateContent` (+ `parseGeminiUsage`: `inputTokens = promptTokenCount`,
  `outputTokens = candidatesTokenCount + thoughtsTokenCount`, absent → zeros; `responseMimeType`,
  `maxTokens`, `temperature`, `timeoutMs`; `generateText` thin wrapper; `GeminiTimeoutError` /
  `GeminiEmptyResponseError`); `GeminiProvider` + `AIGateway` (task routing via flags, ordered
  fallback on error/timeout/empty/schema-invalid, fence stripping + Zod validation, one
  `AICallLog` row per call, cost via `computeTokenCostMicros`) + `IAIGateway` / `AI_GATEWAY`
  contract; `apps/backend/src/prompts/` registry + `definePrompt` + `ResolvedPrompt` + three `v1`
  prompts; `.env.example` `GEMINI_QUALITY_MODEL` + config test; seam-import test (34-4 direction).
- Notes: `config.gemini.qualityModel` landed in 34-2 (the flag provider-map default needed it);
  `.env.example` + the config test landed here. `vitest.config.ts` gains the
  `src/prompts/**/__tests__` include glob so the prompt tests run. Gateway usage/cost on the single
  row is the sum across attempts (vendor-billed tokens of schema-invalid attempts are not lost).
  `AIGateway` writes `provider: "gemini"` on success and `"deterministic"` on total failure.
- Not done / limitations: the gateway is live but not yet called by any seam — 34-6 rewires
  mnemonics, quiz feedback and passage generation; consumers 42/43/44/46 add their tasks.
