# Story 56-1: Minutes rules (backend)

**Status:** planned

## Requirement

**As a** learner, **I want** a 60-minute weekly target and to log any short session, **so that** a 5-minute prompt
counts and the target is reachable.

The speaking routes sit behind `guardrail_nudges_enabled`, off by default, which would make the new tab fail.

### Acceptance criteria

- [ ] A new learner's target is 60; `PUT /v1/speaking/target` with 59 answers 400 and with 60 answers 200; a stored 120
      is still 120 (verify: service and controller tests).
- [ ] A `prompt` log of 5 or 7 minutes is accepted; 0 and 241 are rejected for both types (verify: validation test).
- [ ] Status, log and target answer with the flag off (verify: controller test and integration tests).

### Rules

- `SPEAKING_TARGET_FLOOR_MINUTES` is 60; the cap stays 1200; no data migration.
- Files: `packages/shared-constants/src/speaking-guardrail.js` and `.d.ts`; the `speaking-guardrail` controller, module,
  validation and service; `telemetry/services/guardrailCompliance.ts` comments; `shared/docs/openapi.yaml`.
- Tests to update: shared-constants, service, controller, validation, OpenAPI and `guardrailCompliance` unit tests;
  `tests/integration/release-flag-gated-surfaces.test.ts` and `flag-off-orphan.test.ts` (drop the guardrail cases);
  `SpeakingSettingsSection.test.tsx`.
- The flag key stays defined (epic 57 removes it).

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm run test:full` | not run |

## Status

- Commits: none yet
- Not done / limitations: none yet
