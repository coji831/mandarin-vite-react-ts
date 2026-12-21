---
purpose: "Story 44-03 — POST /v1/assistant/generate/content route and Made-for-You builder on AI_GATEWAY and IAIQuota, charged only after the Guardian passes"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 44-03: Generate-content route and Made-for-You builder

**Status:** planned

## Requirement

**As a** learner, **I want** to build a Made-for-You lesson from items I have studied, **so that** the practice matches what I know.

The route is new: no `ROUTE_PATTERNS` entry exists today. The builder calls `AI_GATEWAY` (production, Gemini-backed), not `AssistantModelAdapter` (the fake on the turn path).

### Acceptance criteria

- [ ] The route key and path are in `packages/shared-constants/src/index.js` `ROUTE_PATTERNS`, copied verbatim; an OpenAPI contract test covers it.
- [ ] Quota is consumed only after the Guardian passes; verify with an integration test.
- [ ] An empty studied set is refused before any model call and no quota is charged; verify with a test.
- [ ] Response uses the `{ success, data }` envelope; verify with the contract test.

### Rules

- Re-check the `AI_GATEWAY` premise at the start of this story (plan Risks). If the builder cannot use it, escalate to the owner.
- Feature `made_for_you`; no idempotency key in v1 (plan D7).
- One regeneration on a Guardian rejection, then `content_rejected` inline.

## Verification

| Command                                              | Result                                 |
| ---------------------------------------------------- | -------------------------------------- |
| `npm run test:full`                                  | planned; filled at build               |
| `npm run typecheck --workspace=@mandarin/backend`    | planned; filled at build               |

## Status

- Commits: none yet.
- Not done / limitations: all of it; planned.
