# Story 56-1: Minutes rules (backend)

**Status:** completed

## Requirement

**As a** learner, **I want** a 60-minute weekly target and to log any short session, **so that** a 5-minute prompt
counts and the target is reachable.

The speaking routes sit behind `guardrail_nudges_enabled`, off by default, which would make the new tab fail.

### Acceptance criteria

- [x] A new learner's target is 60; `PUT /v1/speaking/target` with 59 answers 400 and with 60 answers 200; a stored 120
      is still 120 (verify: service and controller tests).
- [x] A `prompt` log of 5 or 7 minutes is accepted; 0 and 241 are rejected for both types (verify: validation test).
- [x] Status, log and target answer with the flag off (verify: controller test and integration tests).

### Rules

- `SPEAKING_TARGET_FLOOR_MINUTES` is 60; the cap stays 1200; no data migration.
- Files: `packages/shared-constants/src/speaking-guardrail.js` and `.d.ts`; the `speaking-guardrail` controller, module,
  validation and service; `telemetry/services/guardrailCompliance.ts` comments; `shared/docs/openapi.yaml`.
- Tests to update: shared-constants, service, controller, validation, OpenAPI and `guardrailCompliance` unit tests;
  `tests/integration/release-flag-gated-surfaces.test.ts` and `flag-off-orphan.test.ts` (drop the guardrail cases);
  `SpeakingSettingsSection.test.tsx`.
- The flag key stays defined (epic 57 removes it).

## Verification

| Command                                                           | Result                                                  |
| ----------------------------------------------------------------- | ------------------------------------------------------- |
| `npm run test:full`                                               | pass: backend 3927, frontend 2835, srs-core 16 tests    |
| `npm test --workspace=@mandarin/shared-constants`                 | pass: 108 tests (`test:full` does not run this package) |
| `npm run test:integration --workspace=@mandarin/backend -- --run` | pass: 617 tests, 76 files, local test database          |
| `npm run smoke`                                                   | pass (cold and warm)                                    |
| `npm run check`, `format:check`, `lint`, `typecheck`, `build`     | pass                                                    |
| `lint:css`, backend `typecheck`, `check:module-boundaries`        | pass                                                    |
| `npm run check:commit-message`                                    | run after the commit                                    |
| `npm run e2e:screens --workspace=@mandarin/frontend`              | not run (due at epic close)                             |

## Status

- Commits: one story commit (`feat(epic-56): set speaking target to 60 and open speaking routes`)
- Landed: the target floor is 60; prompt and external logs both take 1 to 240 whole minutes; the speaking status, log
  and target routes have no release-flag gate; OpenAPI, unit and integration tests and the Settings tests follow.
- Not done / limitations: `SPEAKING_PROMPT_MINUTES` stays 15 for the epic 37 timed prompt screen, which 56-5
  replaces. The floor also applies to the speaking compliance metric (`guardrailCompliance.ts`), so a learner with no
  study hours set is now measured against 60 minutes.
