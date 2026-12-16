---
purpose: "Implementation spec for story 29.4 — RequireToneGateGuard, the TONE_GATE_REQUIRED error contract, guest signed gate token and the narrow-lock contract for Epics 35/38"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 29-4: `RequireToneGateGuard`, Error Contract and Guest Gate Token

> **BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/story-29-4-require-tone-gate-guard.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/story-29-4-require-tone-gate-guard.md)
> **Last Updated:** December 15, 2026
> **Status:** completed — guard, error contract and guest token service landed 2026-12-14 (owner-approved guest token TTL/route decisions); re-sliced 2026-12-15 for its delivered scope: AC2's queue half → Epics 35/38 study-queue stories and AC3's issuance-on-pass cookie set → Story 29-3 ACs. Preserved history: "in-progress — remaining: AC2's queue half (Epics 35/38 study-queue routes) and AC3's issuance-on-pass cookie set (Story 29-3)"

## Technical Scope

Ship the server-side guard that enforces the tone-gate pass on track-specific study-queue routes only,
the `TONE_GATE_REQUIRED` error contract, and the guest signed gate token. Epic 29 ships the guard and
its contract; Epics 35/38 apply it to the queues they build.

Measured 2026-12-14: guards in `apps/backend/src/nest/guards/` are auth-only (`AuthGuard`,
`OptionalAuthGuard`, `RequireAuthGuard`, sharing helpers in `auth-guard.shared.ts`); no
phase/track/tone-gate guard exists. No track-specific study-queue route
exists: `apps/frontend/src/shared/constants/paths.ts` lists `learn/*` and `practices/*` only, with no
study constant, and `ROUTE_PATTERNS` has no study endpoint. Guest identity is request-shape only
(no guest row; `req.userId` undefined without a verifiable token).

**Files:**

- `apps/backend/src/nest/guards/require-tone-gate.guard.ts` — **NEW**: `RequireToneGateGuard` +
  `TONE_GATE_REQUIRED_ERROR` (403 contract)
- `apps/backend/src/nest/guards/guards.module.ts` — update: provide + export `RequireToneGateGuard`
- `apps/backend/src/shared/infrastructure/security/ToneGateTokenService.ts` — **NEW**: sign/verify
  guest token (`scope: "tone_gate"`, `env`, TTL 86400), `TONE_GATE_TOKEN_COOKIE = "toneGateToken"`
- `apps/backend/src/shared/infrastructure/repositories/ToneGatePassRepository.ts` — **NEW**: shared
  Prisma read of `PhaseGate.toneGatePassed` (used by the guard and the status endpoint)
- `apps/backend/src/nest/shared/shared.module.ts` — update: provide + export `ToneGateTokenService`
  and `ToneGatePassRepository`
- `apps/backend/src/modules/tone-gate/` — update: `ToneGateService` status methods,
  `GET /v1/tone-gate/status` on `ToneGateNestController` (`@UseGuards(OptionalAuthGuard)`),
  `ToneGateModule` imports `SharedModule` + `GuardsModule`
- `packages/shared-constants/src/index.js` (+ `index.d.ts`) — update:
  `ROUTE_PATTERNS.toneGateStatus = "/v1/tone-gate/status"`;
  `ERROR_MESSAGES.TONE_GATE_REQUIRED = "Failed to access gated study queue"`
- `apps/backend/src/nest/guards/__tests__/optional-auth-coverage.test.ts` — update: add the
  `GET /v1/tone-gate/status` row to `OPTIONAL_AUTH_ROUTES`
- tests — **NEW**: `tone-gate-guard` unit + hermetic HTTP matrix, `ToneGateTokenService`,
  `ToneGatePassRepository`, controller/service status branch tests
- contract note for Epics 35/38 — recorded in `epic-35.md` and `epic-38.md` under
  `Incoming from Epic 29` (2026-12-14); linked below

## Implementation Details

### Guard logic (as built)

| Caller             | Pass condition                                                         | Otherwise                     |
| ------------------ | ---------------------------------------------------------------------- | ----------------------------- |
| Registered learner | `PhaseGate.toneGatePassed === true` for the authenticated `req.userId` | 403 `TONE_GATE_REQUIRED`      |
| Guest              | valid server-signed HttpOnly `toneGateToken` cookie (signature + TTL)  | 403 `TONE_GATE_REQUIRED`      |
| Any caller         | —                                                                      | a client boolean never grants |

`RequireToneGateGuard` is provided/exported by `GuardsModule` (same pattern as `RequireAuthGuard`),
not global. Consumers mount `@UseGuards(OptionalAuthGuard, RequireToneGateGuard)` so registered
identity is attached before the pass check. No client boolean, header, query or unsigned cookie is
read.

### Error contract (as built)

- Stable code: `TONE_GATE_REQUIRED`; message `"Failed to access gated study queue"` (backend
  `"Failed to {action} {resource}"` convention), stored in `ERROR_MESSAGES.TONE_GATE_REQUIRED`.
- Deny is `ForbiddenException({ code, message })` → global filter emits
  `{ code: "TONE_GATE_REQUIRED", message: "Failed to access gated study queue", requestId }`.
- The payload carries only `code` + `message` (+ `requestId`) — no score or partial-result details;
  the retry-with-guidance path stays open to an unpassed learner.
- Status endpoint payload is strictly `{ passed: boolean }`.

### Narrow lock — route-matrix contract (as built)

| Route class                                                   | Guard                                     | Status                                                      |
| ------------------------------------------------------------- | ----------------------------------------- | ----------------------------------------------------------- |
| Track-specific study queues (Epics 35/38)                     | `OptionalAuthGuard, RequireToneGateGuard` | Contract recorded; queue half closes with first queue route |
| Browse / read / freeform practice / gate retry / gate surface | none                                      | Open half asserted by hermetic route-matrix test            |
| `GET /v1/tone-gate/status`                                    | `OptionalAuthGuard` only (never the gate) | Returns `{ passed }` for both branches                      |

- Contract for Epics 35/38: mount `RequireToneGateGuard` on each study-queue route only
  (`@UseGuards(OptionalAuthGuard, RequireToneGateGuard)`); no other route adopts it. Recorded in
  [`epic-35.md`](../../planning/epics/epic-35.md) and
  [`epic-38.md`](../../planning/epics/epic-38.md) under `Incoming from Epic 29` (2026-12-14).
- No queue route is invented in this story; `ROUTE_PATTERNS` gains only `toneGateStatus`.

### Guest token (as built)

- `ToneGateTokenService` signs/verifies with `JwtService.JWT_SECRET`; claims `{ scope: "tone_gate",
env }` (env = `APP_ENV ?? "production"`, same rule as `JwtService`); TTL 24 h
  (`TONE_GATE_TOKEN_TTL_SECONDS = 86400`); cookie name `TONE_GATE_TOKEN_COOKIE = "toneGateToken"`
  (owner-approved HttpOnly; SameSite=Lax, Secure outside dev when 29-3 sets the cookie).
- Verification rejects expired, tampered, wrong-scope (e.g. access token), wrong-env and unsigned
  tokens. Issuance-on-pass cookie set belongs to Story 29-3 (per owner scope — not now).

## Architecture Integration

```
Registered:  OptionalAuthGuard → RequireToneGateGuard → ToneGatePassRepository → PhaseGate.toneGatePassed
Guest:       OptionalAuthGuard → RequireToneGateGuard → ToneGateTokenService.isValidToken(cookie)
Queue routes: Epics 35/38 study-queue routes ──adopt──► @UseGuards(OptionalAuthGuard, RequireToneGateGuard)
Open routes:  browse, read, freeform practice, gate retry ──never gated──►
Status:       GET /v1/tone-gate/status (OptionalAuthGuard) → { passed } (registered DB / guest token)
Token issue:  Story 29-3 (on pass) — not implemented here
```

## Technical Challenges & Solutions

**Problem:** there is no route to lock yet — the track-specific study queues are built by Epics 35/38 —
so AC1's end-to-end integration test cannot close inside Epic 29. **Solution:** Epic 29 ships the
guard + `TONE_GATE_REQUIRED` error contract + the guest token and the route-matrix contract; the open
half is asserted by a hermetic route-matrix test now, the queue half closes with the first queue route,
and the carry-forward is recorded in `epic-35.md` and `epic-38.md` under `Incoming from Epic 29`
(2026-12-14).

**Problem:** enforcement is two-part — registered learners have a learner record, guests do not (guest
is an unauthenticated request with `req.userId` undefined). **Solution:** A1 — `toneGatePassed` on
`PhaseGate` for registered learners plus a server-signed HttpOnly token validated by the guard for
guests; a client boolean is never accepted.

**Problem:** the guard lives in `src/nest/guards/` while the `PhaseGate` read and token service are
needed by both the guard and the tone-gate module; importing the module from `GuardsModule` would
create a circular dependency (the module imports `GuardsModule` for `OptionalAuthGuard`).
**Solution:** `ToneGatePassRepository` (a single Prisma read, like `WordRepository`) and
`ToneGateTokenService` live in `src/shared/infrastructure/` and are provided/exposed by
`SharedModule`; `GuardsModule` already imports `SharedModule`, so no cycle exists and Prisma stays
behind the repository abstraction.

**Problem:** the new optional-auth route would trip the Story 25-1 coverage inventory.
**Solution:** `GET /v1/tone-gate/status` is added to `OPTIONAL_AUTH_ROUTES` in the same commit; the
guest behaviour (`{ passed: false }` unless a valid signed cookie, no DB read) and the registered
branch (`ToneGatePassRepository.isToneGatePassed`) are recorded; the inventory test passes.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — `toneGateStatus: "/v1/tone-gate/status"` matches `GET /v1/tone-gate/status`;
      `toneGateDrills` from 29-1 remains `GET /v1/tone-gate/drills`; no study-queue endpoint exists
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (17 modules,
      including `tone-gate` and `goal-router`; 16 modules / 15 features at the 2026-12-14 check) and
      `apps/frontend/src/features/` (16 features; 15 at the 2026-12-14 check) — guards live in
      `apps/backend/src/nest/guards/`; token/pass infra in `src/shared/infrastructure/`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres
      `PhaseGate.toneGatePassed` via `ToneGatePassRepository` (registered); signed cookie token via
      `ToneGateTokenService` (guest)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-14; re-verified 2026-12-15 (Epic 27–30 reconciliation pass — date still current)

## Testing Implementation

| Check                                                                                                                                                     | Result                                                                                                                                                                                                                   |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npx vitest run` on the 29-4 suite (`ToneGateTokenService`, `ToneGatePassRepository`, guard unit + HTTP, optional-auth coverage, `src/modules/tone-gate`) | 9 files, 63 tests passed, exit 0 (2026-12-14)                                                                                                                                                                            |
| Registered without `toneGatePassed` → 403 `TONE_GATE_REQUIRED` (unit + HTTP)                                                                              | pass — exact `{ code, message }`; HTTP envelope `{ code, message, requestId }`                                                                                                                                           |
| Registered with `toneGatePassed` → allowed                                                                                                                | pass — 200 `{ allowed: true, userId }`                                                                                                                                                                                   |
| Guest with valid signed token → allowed; tampered/expired → denied                                                                                        | pass — real token service; valid cookie 200; tampered/expired 403                                                                                                                                                        |
| Client-supplied boolean/header/query/unsigned cookie never grants the pass                                                                                | pass — unit + HTTP denied 403                                                                                                                                                                                            |
| Token claims/TTL: `scope: "tone_gate"`, `env`, 24 h (`86400`); wrong scope/env rejected                                                                   | pass — `ToneGateTokenService.test.ts` (7 tests)                                                                                                                                                                          |
| Status endpoint both branches (`GET /v1/tone-gate/status`)                                                                                                | pass — controller unit tests + hermetic HTTP tests (registered 200 `{passed:true}`, guest cookie 200 `{passed:true}`, guest none `{passed:false}`)                                                                       |
| Guard coverage inventory (`optional-auth-coverage.test.ts`)                                                                                               | pass — 11 tests; `GET /v1/tone-gate/status` row added                                                                                                                                                                    |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                         | exit 0                                                                                                                                                                                                                   |
| `npx vitest run src/nest/shared/__tests__/shared-module.providers.test.ts src/nest/guards/__tests__/auth-guards.test.ts`                                  | 2 files, 21 tests passed, exit 0                                                                                                                                                                                         |
| `npm test --workspace=@mandarin/shared-constants`                                                                                                         | 4 files, 25 tests passed, exit 0                                                                                                                                                                                         |
| `npm run check:module-boundaries` / `npm run format:check:changed`                                                                                        | exit 0 / exit 0                                                                                                                                                                                                          |
| Route matrix: study-queue gated, browse/read/freeform/retry stay open                                                                                     | open half pass (hermetic probe route 200 for unpassed guest); queue half closes with Epics 35/38 (contract documented) — AC2 re-sliced 2026-12-15: open half ticked, queue half moved to Epics 35/38 study-queue stories |
| Fix pass `5d84b4a8`                                                                                                                                       | record casts removed; `GET /v1/tone-gate/status` added to OpenAPI; header comments added                                                                                                                                 |

## Implementation Status

- **Status**: completed — implementation landed 2026-12-14; re-sliced 2026-12-15 for its delivered
  scope: AC2's queue-half route-matrix moved to Epics 35/38 first study-queue stories and AC3's
  issuance-on-pass cookie set moved to Story 29-3 ACs (both recorded as receiving obligations); the
  guard, error contract and guest-token signing/validation are verified in code and tests 2026-12-15.
  Preserved history: "in-progress — remaining: AC2's queue half (Epics 35/38 study-queue routes adopt
  the guard) and AC3's issuance-on-pass cookie set (Story 29-3)".
- **PR**: #71
- **Merge Date**: 2026-12-15
- **Key Commit**: b771b3b4 — `feat(story-29-4): add RequireToneGateGuard and guest gate token`;
  fixes `5d84b4a8` — `fix(story-29-4): drop record casts, add status openapi and comments`

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR; Key Commit is backfilled
> from git history.
