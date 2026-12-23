---
purpose: "Story 48-10 - VER-03: route-level RBAC isolation, API rate-limit check and audio cache latency check, recorded"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 48-10: VER-03 RBAC, rate limit and audio latency

**Status:** planned

## Requirement

**As a** platform owner, **I want** the access, rate-limit and audio latency checks run and recorded, **so that** the launch gate VER-03 has evidence.

- RBAC: the 48-2 route matrix (the S-12B admin console is deferred, so the check is route-level only).
- Rate limit: `apps/backend/src/nest/rate-limit.config.ts` (`express-rate-limit` is a backend dependency).
- Audio: the existing GCS signed-URL and cache path (`apps/backend/src/modules/audio/services/AudioUrlSigner.ts`, `AudioPathCache.ts`). No CDN exists in the tree.

Open tooling point: the load harness `apps/backend/scripts/loadTest.yml` exists, but `artillery` is not declared in any `package.json`. The story either declares the runner through `add-a-gate` or replaces it with a declared tool. This is recorded in the story before any load run.

### Acceptance criteria

- [ ] The route-level RBAC check passes and is recorded (AC7).
- [ ] The API rate-limit check passes and is recorded (AC7).
- [ ] The audio cache latency check on the existing signed-URL and cache path passes and is recorded (AC7).

### Rules

- Do not test a CDN; it is out of v1 (owner cost decision).

## Verification

| Command                                                  | Result                  |
| -------------------------------------------------------- | ----------------------- |
| `npm run test:integration --workspace=@mandarin/backend` | planned (disposable DB) |
| load runner (declared in this story)                     | planned                 |

## Status

- Commits: none yet.
- Not done / limitations: the load runner is unresolved (`artillery` is not in `package.json`).
