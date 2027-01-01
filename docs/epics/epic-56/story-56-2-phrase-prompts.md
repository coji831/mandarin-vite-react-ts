# Story 56-2: Phrase prompts and per-word heard and said (backend)

**Status:** completed

## Requirement

**As a** signed-in learner, **I want** the words I heard and said recorded, **so that** Progress can count them.

The eight prompts and their word ids are in the [epic README](README.md#prompts).

### Acceptance criteria

- [x] Every prompt word id exists in `content/seed/phase2/words.json` and the words match the sentence (verify: content
      test).
- [x] An additive migration adds `SpeakingWordRecord` (verify: migration test).
- [x] "heard" then "said" for one prompt leaves one row per word with both times; a repeat changes nothing (verify:
      database and controller tests).
- [x] `POST /v1/speaking/words` answers 401 without sign-in and 400 for an unknown prompt or action.

### Rules

- `SPEAKING_PHRASE_PROMPTS` in `speaking-guardrail.js`, exported from the shared-constants index; the route is
  `ROUTE_PATTERNS.speakingWords`.
- `RequireAuthGuard` and `DenyAdminStudyWriteGuard`, no release flag; classify the route as a study write in
  `tests/integration/admin-study-write-refusal.test.ts`.
- Word ids come from the prompt on the server, never from the client; the first time per word and action is kept; ids
  missing from the database are skipped.
- Also: Prisma schema and migration, controller, service, repository, shared-types, `openapi.yaml`.

### Response body

`POST /v1/speaking/words` answers 200 with `SpeakingWordsResponse` (shared-types):

```json
{
  "promptId": "ask-name",
  "action": "heard",
  "wordIds": ["w_00271", "w_00176", "w_00328", "w_00245"]
}
```

`wordIds` are the prompt's words that are now marked, in sentence order; ids missing from the database are left out.
Errors: 400 `VALIDATION_ERROR`, 401 `AUTH_REQUIRED`, 403 for an admin, 500 `SAVE_FAILED`, each with the message
"Failed to save speaking words" except the two guard refusals.

## Verification

| Command                                                | Result                                                          |
| ------------------------------------------------------ | --------------------------------------------------------------- |
| `npm run env:doctor`                                   | DATABASE_URL and TEST_DATABASE_URL both LOCAL on localhost:5434 |
| `npm run db:migrate:deploy`, `npm run db:test:migrate` | migration applied to `app` and `app_test`                       |
| `prisma migrate diff` (database to schema)             | empty migration                                                 |
| `npm run story:check`                                  | passed (lint, typecheck, full tests, integration)               |
| `npm run test:full`                                    | backend 3948, frontend 2835, srs-core 16 passed                 |
| `npm run test:integration` (in `apps/backend`)         | 77 files, 621 tests passed                                      |
| `npm test --workspace=@mandarin/shared-constants`      | 10 files, 109 tests passed                                      |
| `npm run format:check`, `lint`, `build`, `check`       | passed                                                          |
| `npm run check:module-boundaries`                      | passed                                                          |
| `npm run smoke`                                        | not run: no client calls the route until 56-5                   |

## Status

- Commits: one story commit
- Landed: eight prompts in `SPEAKING_PHRASE_PROMPTS`, the `SpeakingWordRecord` table and migration,
  `POST /v1/speaking/words`, shared types and OpenAPI.
- Not done / limitations: no client calls the route yet (56-5); account export of the new table is epic 58.
