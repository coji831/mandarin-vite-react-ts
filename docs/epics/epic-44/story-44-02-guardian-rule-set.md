---
purpose: "Story 44-02 — Guardian rule set: vocab whitelist, content_id existence, grammar constraint, deterministic sanitize, with rejection tests"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 44-02: Guardian rule set

**Status:** planned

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

| Command                                              | Result                                 |
| ---------------------------------------------------- | -------------------------------------- |
| `npm run test:full`                                  | planned; filled at build               |
| `npm run check:module-boundaries`                    | planned; filled at build               |

## Status

- Commits: none yet.
- Not done / limitations: all of it; planned.
