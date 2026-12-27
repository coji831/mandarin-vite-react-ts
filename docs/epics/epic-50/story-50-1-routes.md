---
purpose: "Story 50-1: Addresses and redirects"
status: active
last-verified: 2026-12-26
type: story
---

# Story 50-1: Addresses and redirects

**Status:** completed

## Requirement

**As a** learner, **I want** short addresses that match the tabs, **so that** I can find my way and old bookmarks still work.

The route table in the epic README is the contract.

### Acceptance criteria

- [x] `paths.ts` holds every new address; no old address string is left in `apps/frontend/src` outside the redirect list.
- [x] A test visits every old address and lands on the new one with parameters and query intact.
- [x] `pageChrome.ts` gives each new address the archetype its old address had.
- [x] Existing unit, story and e2e tests pass against the new addresses.

### Rules

- Redirects replace history, so Back does not loop.
- Search for hardcoded paths as well as constants (for example `QuizResults`).

## Verification

| Command                                                 | Result                                                                           |
| ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `npm run test:full`                                     | exit 0: frontend 301 files / 2409 tests, backend 360 / 3682, shared-utils 1 / 16 |
| `npm run format:check`                                  | exit 0                                                                           |
| `npm run lint`                                          | exit 0: 0 errors, 32 warnings                                                    |
| `npm run lint:css --workspace=@mandarin/frontend`       | exit 0: 0 errors, 6 warnings                                                     |
| `npm run build`                                         | exit 0                                                                           |
| `npm test`                                              | exit 0                                                                           |
| `npm run check:env-template`                            | exit 0: 0 missing, 0 unused                                                      |
| `npm run test-storybook --workspace=@mandarin/frontend` | exit 0: 65 files / 290 tests                                                     |
| `npm run e2e`                                           | exit 0: writing-practice, assistant-panel and exam-prep pass                     |
| `npm run check:page-inventory`                          | exit 0: 29 entries conform                                                       |
| `npm run design-audit:foundation`                       | exit 0                                                                           |
| `npm run check:doc-links`                               | exit 0 after updating the spine canary file count                                |
| `npm run check:system-map`                              | exit 0 after `npm run generate:system-map`                                       |

## Status

- Commits: one, `feat(epic-50): move pages to the new addresses with redirects`.
- Landed: the new addresses in `paths.ts`, the redirects in `router/legacyRedirects.ts`, and the practices hub
  removed (its quiz picker is now the `/test/quiz` entry surface). Until story 50-2 replaces the side nav, it
  lists Review and Quiz in place of Practices.
- Not done / limitations: the HSK page link to the quiz is story 50-4. The "Back to quizzes" button in the empty
  state of four quiz formats (cloze, dictation, sentence building, tone judgment) does nothing: no caller passes
  `onExit`, as before this story.
