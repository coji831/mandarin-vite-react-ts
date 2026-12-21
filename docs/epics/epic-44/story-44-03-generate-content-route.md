---
purpose: "Story 44-03 — POST /v1/assistant/generate/content route and Made-for-You builder on AI_GATEWAY and IAIQuota, charged only after the Guardian passes"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 44-03: Generate-content route and Made-for-You builder

**Status:** completed

## Requirement

**As a** learner, **I want** to build a Made-for-You lesson from items I have studied, **so that** the practice matches what I know.

The route is new: no `ROUTE_PATTERNS` entry exists today. The builder calls `AI_GATEWAY` (production, Gemini-backed), not `AssistantModelAdapter` (the fake on the turn path).

### Acceptance criteria

- [x] The route key and path are in `packages/shared-constants/src/index.js` `ROUTE_PATTERNS`, copied verbatim; an OpenAPI contract test covers it (`assistant-generate-content-openapi.test.ts`).
- [x] Quota is consumed only after the Guardian passes (`GenerateContentService.test.ts`, unit level with the real Guardian and a fake quota; no database integration test in this story).
- [x] An empty studied set is refused before any model call and no quota is charged (`GenerateContentService.test.ts`, cold start and guest cases).
- [x] Response uses the `{ success, data }` envelope (`GenerateContentEnvelope`; `assistant-generate-content-openapi.test.ts`, controller test).

### Rules

- Re-check the `AI_GATEWAY` premise at the start of this story (plan Risks). If the builder cannot use it, escalate to the owner.
- Feature `made_for_you`; no idempotency key in v1 (plan D7).
- One regeneration on a Guardian rejection, then `content_rejected` inline.

## Verification

| Command                                                                                               | Result                                                                                                                                                                                                                                 |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:full`                                                                                   | pass: 270 files / 2841 tests (backend), 263 files / 2060 tests (second project); includes the new builder, controller, prompt and OpenAPI suites                                                                                       |
| `npx vitest run` on `GenerateContentService.test.ts`                                                  | 18 pass: cold start (user, grammar-only, guest) refused with zero gateway calls and zero consume; quota pre-check; charge after the body only; Guardian regeneration; content_rejected with zero consume; gateway failure; spike cases |
| `npx vitest run` on `assistant-generate-content.controller.test.ts`                                   | pass: envelope, 11 boundary rejections before the builder, 409 / 429 / 422 / 503 / 500 mapping, OptionalAuthGuard and 200 metadata                                                                                                     |
| `npx vitest run` on `assistant-generate-content-openapi.test.ts`, goal-router and study-queue OpenAPI | pass: ROUTE_PATTERNS key, operation, envelope, error statuses, closed request schema, header counts (77 paths, 24 modules)                                                                                                             |
| `npm run typecheck --workspace=@mandarin/backend`                                                     | pass (tsc --noEmit, no errors)                                                                                                                                                                                                         |
| `npm run check:module-boundaries`                                                                     | pass (direction rule and naming guard clean)                                                                                                                                                                                           |
| `npm run format:check`                                                                                | pass (all matched files use Prettier code style)                                                                                                                                                                                       |
| `npm run lint`                                                                                        | 0 errors; warnings are in frontend files this story does not touch; backend eslint on touched files clean                                                                                                                              |
| `npm run build`                                                                                       | pass                                                                                                                                                                                                                                   |
| `npm run lint:css --workspace=@mandarin/frontend`                                                     | pass (frontend untouched)                                                                                                                                                                                                              |

## Spike result (structured output and Guardian ids)

- Premise: `AI_GATEWAY` is the production path (`apps/backend/src/modules/ai/nest/ai.module.ts`, `GeminiProvider`); `AssistantModule` imports it. `FakeAssistantModelAdapter` is on the turn path only. Confirmed.
- Schema: the gateway passes `responseMimeType: application/json` to Gemini and no `responseSchema`. Shape is constrained by the prompt text and by Zod validation in the gateway (`parseStructuredOutput`, schema-invalid gives `ok: false`). Ids are not constrained at the provider.
- Guardian covers ids: a schema-valid body with an unknown id, or with a studied-but-missing vocabulary id, is rejected, regenerated once, then `content_rejected` with no charge. A malformed body gives a generation error with no charge. Covered by the spike tests in `GenerateContentService.test.ts`.
- Decision: the Guardian is the id gate. Adding a provider-side response schema would change the shared Gemini client and is out of this story.

## Status

- Commits: the story commit (`feat(epic-44): generate/content route with guardian and quota (44-03)`); SHA derived at close by `npm run epic:close`.
- Landed: `packages/shared-types/src/assistant-content.ts` (GenerateContentRequest, GenerateContentResponse, GenerateContentEnvelope); `packages/shared-constants/src/index.js` and `index.d.ts` (`assistantGenerateContent`); `apps/backend/src/prompts/made-for-you/v1.ts` (prompt, registered as `made_for_you`); `apps/backend/src/modules/assistant/types/generate-content.ts` (refusal errors, bounds); `apps/backend/src/modules/assistant/services/GenerateContentService.ts` (builder); `apps/backend/src/modules/assistant/nest/assistant-nest.controller.ts` (`POST /v1/assistant/generate/content`); `apps/backend/src/modules/assistant/nest/assistant.module.ts` (DI); `apps/backend/src/shared/docs/openapi.yaml` (path and schemas; assistant banner); optional-auth inventory row; tests under `apps/backend/src/modules/assistant/` and `apps/backend/src/prompts/__tests__/`.
- Decisions applied: studied set from 44-01 loader, imported not redeclared; Guardian context from the real word and grammar repositories; quota feature `made_for_you`, no idempotency key (D7); `OptionalAuthGuard` on the route; one regeneration.
- Not done / limitations: no database integration test (the quota-after-Guardian ordering is covered by unit tests with the real Guardian and a fake quota). A guest always gets `STUDIED_SET_EMPTY` because the loader returns an empty set for a guest (44-01 contract); the epic's guest `made_for_you` bucket is unreachable until the owner decides a guest whitelist source. The cold start refuses when the studied set holds no vocabulary, not when it is empty overall. The 429 body carries `reason` but no `resetAt`. The success body uses `{ success, data }` as the AC requires; the explain route returns its body unwrapped, so the two routes differ. Grammar constraint source is still undefined (v1 empty list).
- 2026-12-21: 429 QUOTA_EXHAUSTED body now carries `resetAt` (next UTC midnight after the refusal, derived in `GenerateContentService` from its injected clock for both the headroom and post-consume refusals). The derived reset is not a shared-contract change: `IAIQuota` and `AIQuotaState` are untouched. The global exception filter forwards `resetAt` as it forwards `reason`.
