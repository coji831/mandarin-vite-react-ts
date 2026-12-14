---
purpose: "Implementation spec for story 29.4 — RequireToneGateGuard, the TONE_GATE_REQUIRED error contract, guest signed gate token and the narrow-lock contract for Epics 35/38"
status: planned
last-verified: 2026-12-14
type: story
---

# Implementation 29-4: `RequireToneGateGuard`, Error Contract and Guest Gate Token

> **BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/story-29-4-require-tone-gate-guard.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/story-29-4-require-tone-gate-guard.md)
> **Last Updated:** December 14, 2026
> **Status:** planned — blocked on 34 → 31 → Q11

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

- `apps/backend/src/nest/guards/` — **NEW** guard file (path fixed at implementation; existing guard
  files are `auth-guard.ts` (`AuthGuard`), `optional-auth.guard.ts` (`OptionalAuthGuard`),
  `require-auth.guard.ts` (`RequireAuthGuard`) and `auth-guard.shared.ts` (shared helpers))
- `packages/shared-constants/src/index.js` — update if the error contract constant lives there (fixed
  at implementation)
- shared error contract type — update (path fixed at implementation)
- tests for registered and guest branches and the route matrix — **NEW**
- contract note for Epics 35/38 — linked in this doc and recorded in `epic-35.md` and `epic-38.md`
  under `Incoming from Epic 29` (2026-12-14)

## Implementation Details

### Guard logic (planned)

| Caller             | Pass condition                                                      | Otherwise                              |
| ------------------ | ------------------------------------------------------------------- | -------------------------------------- |
| Registered learner | `PhaseGate.toneGatePassed === true` for the authenticated user      | deny with `TONE_GATE_REQUIRED`         |
| Guest              | valid server-signed, HttpOnly gate token (signature + TTL verified) | deny with `TONE_GATE_REQUIRED`         |
| Any caller         | —                                                                   | a client boolean never grants the pass |

### Error contract (planned)

- Stable code: `TONE_GATE_REQUIRED`.
- Payload does not leak score details; the retry-with-guidance path stays open to an unpassed learner.
- The error tells the client to send the learner to the gate surface (route TBD).

### Narrow lock (planned)

- Guard applied to track-specific study-queue routes **only**.
- Browsing, reading, freeform practice and gate retry stay open (asserted by a route-matrix test on
  both halves; the queue half closes when a queue route exists in Epics 35/38).
- Contract for Epics 35/38: mount `RequireToneGateGuard` on each study-queue route; no other route
  adopts it.

### Guest token (planned)

- Issued server-side on pass; server-signed, HttpOnly, short TTL; validated by the guard.
- TTL/persistence is an owner decision (TBD); no client flag is accepted.

## Architecture Integration

```
Registered:  request → RequireToneGateGuard → PhaseGate.toneGatePassed (29.2) → allow / TONE_GATE_REQUIRED
Guest:       request → RequireToneGateGuard → verify signed HttpOnly gate token (29.4) → allow / deny
Queue routes: Epics 35/38 study-queue routes ──adopt──► RequireToneGateGuard
Open routes:  browse, read, freeform practice, gate retry ──never gated──►
Gate surface (29.6) issues the token on pass via the server (path fixed at implementation)
```

## Technical Challenges & Solutions

**Problem:** there is no route to lock yet — the track-specific study queues are built by Epics 35/38 —
so AC1's end-to-end integration test cannot close inside Epic 29. **Solution:** Epic 29 ships the
guard + `TONE_GATE_REQUIRED` error contract + the guest token and the route-matrix contract; the
queue-half test closes with the first queue route, and the carry-forward is recorded in `epic-35.md`
and `epic-38.md` under `Incoming from Epic 29` (2026-12-14).

**Problem:** enforcement is two-part — registered learners have a learner record, guests do not (guest
is an unauthenticated request with `req.userId` undefined). **Solution:** A1 — `toneGatePassed` on
`PhaseGate` for registered learners plus a server-signed HttpOnly token validated by the guard for
guests; a client boolean is never accepted.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — no study or tone-gate endpoint exists there; none is documented as existing
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (15 modules, no
      study/quota module) and `apps/frontend/src/features/` (15 features) — guards live in
      `apps/backend/src/nest/guards/`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres
      `PhaseGate` for registered learners; signed token for guests
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-14

## Testing Implementation

Planned verification (not yet run — blocked on 34 → 31 → Q11):

| Check                                                                 | Result                             |
| --------------------------------------------------------------------- | ---------------------------------- |
| Registered without `toneGatePassed` → `TONE_GATE_REQUIRED`            | not run (blocked)                  |
| Registered with `toneGatePassed` → allowed                            | not run (blocked)                  |
| Guest with valid signed token → allowed; tampered/expired → denied    | not run (blocked)                  |
| Client-supplied boolean never grants the pass                         | not run (blocked)                  |
| Route matrix: study queue gated, browse/read/freeform/retry stay open | queue half closes with Epics 35/38 |
