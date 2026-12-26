---
purpose: "Story 50-1: Addresses and redirects"
status: active
last-verified: 2026-12-26
type: story
---

# Story 50-1: Addresses and redirects

**Status:** planned

## Requirement

**As a** learner, **I want** short addresses that match the tabs, **so that** I can find my way and old bookmarks still work.

The route table in the epic README is the contract.

### Acceptance criteria

- [ ] `paths.ts` holds every new address; no old address string is left in `apps/frontend/src` outside the redirect list.
- [ ] A test visits every old address and lands on the new one with parameters and query intact.
- [ ] `pageChrome.ts` gives each new address the archetype its old address had.
- [ ] Existing unit, story and e2e tests pass against the new addresses.

### Rules

- Redirects replace history, so Back does not loop.
- Search for hardcoded paths as well as constants (for example `QuizResults`).

## Verification

| Command | Result |
| ------- | ------ |
|         |        |

## Status

- Commits:
- Not done / limitations:
