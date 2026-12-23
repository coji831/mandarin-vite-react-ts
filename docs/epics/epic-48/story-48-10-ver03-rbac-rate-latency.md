---
purpose: "Story 48-10 - VER-03: route-level RBAC isolation, API rate-limit check and audio cache latency check, recorded"
status: completed
last-verified: 2026-12-23
type: story
---

# Story 48-10: VER-03 RBAC, rate limit and audio latency

**Status:** completed

## Requirement

**As a** platform owner, **I want** the access, rate-limit and audio latency checks run and recorded, **so that** the launch gate VER-03 has evidence.

- RBAC: the 48-2 route matrix (the S-12B admin console is deferred, so the check is route-level only).
- Rate limit: `apps/backend/src/nest/rate-limit.config.ts` (`express-rate-limit` is a backend dependency).
- Audio: the existing GCS signed-URL and cache path (`apps/backend/src/modules/audio/services/AudioUrlSigner.ts`, `AudioPathCache.ts`). No CDN exists in the tree.

Load-runner point, resolved by the architect (2026-12-23): the load harness `apps/backend/scripts/loadTest.yml` stays inert. `artillery` is not declared in any `package.json`, and this story does not add it. The harness is named as a post-v1 enhancement, and no load run is claimed.

### Acceptance criteria

- [x] The route-level RBAC check passes and is recorded (AC7). Narrowed: the 48-2 matrix, route-level only (see Narrowings).
- [x] The API rate-limit check passes and is recorded (AC7). `apps/backend/tests/integration/nest/ver03-rate-limit.test.ts`, in process, on the real Nest shell.
- [x] The audio cache latency check on the existing signed-URL and cache path passes and is recorded (AC7). Narrowed: in-process, GCS and TTS stubbed, no network and no CDN (see Narrowings). `apps/backend/tests/integration/ver03-audio-cache-latency.test.ts`.

### Rules

- Do not test a CDN; it is out of v1 (owner cost decision).

## Design (architect decisions, 2026-12-23)

- **RBAC.** Re-uses the 48-2 route matrix (`apps/backend/tests/admin-route-matrix.test.ts`, which enumerates the admin routes from Nest metadata and checks deny-by-default, Learner 403 and anonymous 401). No new RBAC code.
- **Rate limit.** The limiter returns 429 past its budget on the real app, in process. The budget is read from `CLIENT_ERRORS_LIMITER_CONFIG` (30 per minute per client IP on the public `POST /api/v1/client-errors`, which only logs and writes no row). Requests under the budget are accepted; the request past it is refused with 429 and the limiter body; another IP is still accepted.
- **Audio.** The in-process p95 of the signed-URL path over a fixed run of cache-hit calls, plus a check that the second call is a cache hit. `AudioService.getTtsUrl` runs the real `AudioSynthesizer`, `AudioPathCache` and signer call; the GCS, TTS and cache ports are stubbed.

## Results (2026-12-23, verbatim)

Isolated run of the three files (`Test Files 3 passed (3)`, `Tests 11 passed (11)`). The same tests also passed inside the full integration run below.

```
VER-03 rate limit: configured budget 30 requests per window per client IP
VER-03 rate limit: accepted under budget 30 of 30
VER-03 rate limit: request 31 from the same IP -> status 429, body {"error":"Too many client error reports.","code":"RATE_LIMIT"}
VER-03 audio signed-URL path (in process, stubbed GCS, TTS and cache): cache-hit calls 1000, cached 1000, synthesis calls 1, uploads 1, p50 0.0048 ms, p95 0.0067 ms, max 0.0957 ms
```

The audio p95 was 0.0074 ms in an earlier isolated run of the same file, so the figure varies between runs. The recorded value is the run above. The story sets no latency ceiling, so the figure is recorded and not gated.

## Verification

| Command                                                                                                                                                                                        | Result                                                                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `npx vitest run tests/admin-route-matrix.test.ts --reporter=verbose` (apps/backend, hermetic, RBAC)                                                                                            | `Test Files 1 passed (1)`, `Tests 18 passed (18)`, 0 skipped                                                                         |
| `RUN_DB_WRITE_TESTS=1 npx vitest run --config vitest.integration.config.ts tests/integration/nest/ver03-rate-limit.test.ts tests/integration/ver03-audio-cache-latency.test.ts` (apps/backend) | `Test Files 2 passed (2)`, `Tests 6 passed (6)`, 0 skipped                                                                           |
| `RUN_DB_WRITE_TESTS=1 npm run test:integration` (apps/backend, full suite, the same run as 48-9)                                                                                               | `Test Files 62 passed (62)`, `Tests 536 passed (536)`, 0 skipped (the log prints no skipped count)                                   |
| `npm run typecheck` and `npm run lint` (apps/backend)                                                                                                                                          | exit 0 and exit 0 (`tsc --noEmit`, `eslint .`). Neither gate covers `tests/`; the new files were checked with a scratch `tsc` config |
| `npm run format:check` (root, after this doc and the 48-9 doc were written)                                                                                                                    | see the final run recorded in the epic README                                                                                        |
| load runner (`apps/backend/scripts/loadTest.yml`)                                                                                                                                              | not run. Inert: `artillery` is not declared in any `package.json`. Named as a post-v1 enhancement                                    |

## Narrowings (recorded 2026-12-23)

- **RBAC is route-level only.** The check is the 48-2 matrix. The S-12B admin console is deferred (C9), so no screen is tested.
- **Rate limit is in process and single instance.** The limiter counter is in memory. The check proves the budget on the real app in one process. It does not measure a distributed counter, Railway's edge proxy, or load.
- **Audio is in process with stubbed external ports.** The timing covers the service path (existence check, path cache, URL signing call) with GCS, the TTS client and the cache stubbed. It does not claim GCS network latency, a real GCS signature cost, or a CDN. No CDN exists in the tree (out of v1, owner cost decision).
- **No audio latency ceiling (architect, 2026-12-23).** The binding text sets none, so p95 is recorded, not gated. The pass criterion is cache-hit semantics: 1,000 of 1,000 hits, one synthesis, one upload. The figure is not a claim about production latency.
- **No load run.** `apps/backend/scripts/loadTest.yml` is inert and not run. `artillery` is not added to any `package.json`. It is named as a post-v1 enhancement.

## Status

- Ratified (architect, 2026-12-23): record-only latency, CDN out of v1.
- Commits: none yet. The code and the test files are in the working tree; the commit is held because the repo's commit gate needs the user's own "commit allowed" in chat.
- Not done / limitations: the load runner is inert, as recorded above. External network latency and the CDN are not claimed.
