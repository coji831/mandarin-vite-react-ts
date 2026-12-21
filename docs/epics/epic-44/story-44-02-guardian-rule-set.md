---
purpose: "Story 44-02 — Guardian rule set: vocab whitelist, content_id existence, grammar constraint, deterministic sanitize, with rejection tests"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 44-02: Guardian rule set

**Status:** completed

## Requirement

**As a** platform owner, **I want** every generated item checked deterministically before a learner sees it, **so that** no out-of-whitelist or unknown content reaches a learner.

No model is involved in the Guardian. The rule set lives in `apps/backend/src/modules/assistant/types/guardian.ts`.

### Acceptance criteria

- [ ] `vocab_not_studied`, `content_id_missing` and `grammar_constraint` each reject, with a unit test per code.
- [ ] `unsafe_text_sanitized` is recorded and never rejects; verify with a unit test.
- [ ] `sanitized: true` is set only by `ContentGuardian`; verify by grep and a test.

### Rules

- `ok` is false only for whitelist, id or grammar violations; sanitize never rejects.
- Do not start this story until the grammar constraint source is confirmed (plan open question) and the structured-output spike for id checks is done.

## Verification

| Command                                                                                                                                | Result                                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run src/modules/assistant/__tests__/guardian.test.ts src/modules/assistant/__tests__/guardian-rejection.test.ts` (backend) | 2 files, 22 tests pass: each rejection code, sanitize-not-reject, `sanitized: true` grep, fake-repository rejection |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                      | pass (tsc --noEmit, no errors)                                                                                      |
| `npm run check:module-boundaries`                                                                                                      | pass (direction rule and naming guard clean)                                                                        |
| `npm run lint`                                                                                                                         | 0 errors across both workspaces; no warnings in the files added by this story                                       |
| `npm run build`                                                                                                                        | pass                                                                                                                |
| `npm run test:full`                                                                                                                    | pass: 263 files, 2060 tests (exit 0)                                                                                |
| `npx prettier --check` on the touched files                                                                                            | pass                                                                                                                |

## Status

- Commits: the story commit (`feat(epic-44): content guardian rule set and sanitize (44-02)`); SHA derived at close by `npm run epic:close`.
- Landed: `packages/shared-types/src/assistant-content.ts` (GeneratedItem, GeneratedContentCandidate, GeneratedContent; re-exported from `index.ts`); `apps/backend/src/modules/assistant/types/guardian.ts` (GuardianViolationCode, GuardianViolation, GrammarConstraint, GuardianContext, GuardianVerdict, `ContentGuardian.check`, `sanitizeText`, `wordIdsFromStudiedKeys`, `createGuardianContext`, `V1_GRAMMAR_CONSTRAINTS = []`); tests under `apps/backend/src/modules/assistant/__tests__/`.
- Decisions applied: whitelist is the `word:` keys only (D1); v1 grammar check is `grammarPatternExists` with an explicit empty constraint list; the Guardian imports no Prisma and calls no model or quota.
- Not done / limitations: no Guardian is wired into a route yet (44-03). The grammar constraint source is still undefined (open question, v1 empty list). The `check` signature is async because the existence checks are Prisma-backed; the plan's contract did not specify this. The `GeneratedContent` shapes were created in 44-02 because `GuardianVerdict.sanitized` needs them; the epic README lists them as new in 44-03.
