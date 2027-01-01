# Story 56-2: Phrase prompts and per-word heard and said (backend)

**Status:** planned

## Requirement

**As a** signed-in learner, **I want** the words I heard and said recorded, **so that** Progress can count them.

The eight prompts and their word ids are in the [epic README](README.md#prompts).

### Acceptance criteria

- [ ] Every prompt word id exists in `content/seed/phase2/words.json` and the words match the sentence (verify: content
      test).
- [ ] An additive migration adds `SpeakingWordRecord` (verify: migration test).
- [ ] "heard" then "said" for one prompt leaves one row per word with both times; a repeat changes nothing (verify:
      database and controller tests).
- [ ] `POST /v1/speaking/words` answers 401 without sign-in and 400 for an unknown prompt or action.

### Rules

- `SPEAKING_PHRASE_PROMPTS` in `speaking-guardrail.js`, exported from the shared-constants index; the route is
  `ROUTE_PATTERNS.speakingWords`.
- `RequireAuthGuard` and `DenyAdminStudyWriteGuard`, no release flag; classify the route as a study write in
  `tests/integration/admin-study-write-refusal.test.ts`.
- Word ids come from the prompt on the server, never from the client; the first time per word and action is kept; ids
  missing from the database are skipped.
- Also: Prisma schema and migration, controller, service, repository, shared-types, `openapi.yaml`.

## Verification

| Command                                        | Result  |
| ---------------------------------------------- | ------- |
| `npm run env:doctor`                           | not run |
| `npm run test:full`                            | not run |
| `npm run test:integration` (in `apps/backend`) | not run |

## Status

- Commits: none yet
- Not done / limitations: none yet
