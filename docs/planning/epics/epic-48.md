---
purpose: "Release readiness — minimal RBAC, end-to-end verification across every CR/PS path, feature flags, gated rollout and rollback. Carries MVP-14, 16, 17 and VER-01..04."
status: ratified
last-verified: 2026-12-16
type: planning
---

# Epic 48 — Release Readiness _(Sprint 8, Release Readiness)_

**Goal:** ship it safely. Every acceptance criterion the research wrote is exercised end to end, the
surfaces are behind flags, and a bad cohort can be rolled back without a deploy.

**Carries:** MVP-14, MVP-16, MVP-17, and launch gates VER-01 to VER-04.

**Boundary — IN:**

- **Minimal RBAC:** Learner and Admin roles, with admin limited to what exists — curriculum tags and
  feature flags. **No admin console screen** (the pack's S-12B — deferred, C9); tagging is seed data
  and flags are config, so the surface waits for a second human who needs it. Server-side guards on
  the dataset / HSK-mapping / flag routes; **deny-by-default**; an admin **cannot read decrypted PII**
  (`encrypted_pii_profile`); every admin write (curriculum edit, carryover-weight change, flag
  toggle) appends an **audit-log** row — who / when / what (F-05, recorded 2026-12-16).
- **End-to-end suite** across the whole chain: router → tone gate → both loops → writing → reader →
  pivot → bridge, covering the CR and PS criteria and the four skill dimensions; plus the
  guarded-route matrix test (every admin route rejects a Learner token — F-05).
- **Feature flags** for the pivot, the bridge, the writing surface and the guardrail nudges — server-side
  store, per-learner override, **evaluated at the API/router** (enforcement is server-side; a client
  flag is not enforcement), and **telemetry is non-blocking** (async, never fails or slows a request)
  — ADR-06, F-15, recorded 2026-12-16.
- **Launch gates VER-01..VER-04 (F-06, recorded 2026-12-16):** **VER-01** staging UAT with a Mandarin
  tutor and beta learners on HSK 1-2 alignment, prompt quality and audio pacing; **VER-02** carryover
  accuracy and lag-threshold audit — the S-11 carryover maths and the Week-4 / Month-4 pivot telemetry
  over **≥ 16 simulated weeks**; **VER-03** route-level RBAC isolation (the S-12B admin console is
  deferred — C9 — so the check is the route-level guard matrix: every admin route rejects Learner
  tokens, an admin token cannot mutate study state) plus API rate-limiting and the audio CDN/cache
  latency check; **VER-04** the gated rollout (below) and rollback drill.
- **Gated rollout:** 10% → 50% → 100% with the retention and churn baselines from 47 as the stop signal.
- **Rollback drill:** revert a flag and confirm the product returns to the prior state without data loss;
  a **1-click rollback runbook** is committed in the repo (F-13, recorded 2026-12-16).
- **Staging data hygiene (F-07, recorded 2026-12-16):** the staging seed carries **zero raw PII**;
  `UserAccount.encrypted_pii_profile` is stored separately from the pseudonymous `user_id` (the rule
  is owned by Epic 27), asserted at staging seed time.
- **UAT** with a Mandarin tutor and beta learners on HSK 1-2 alignment, prompt quality and audio pacing.

**Boundary — NON-GOALS (OUT):** an admin console; tutor portal; multi-tenant or SSO; a second
environment tier; 60 fps stroke validation (post-v1).

**Rough AC (9):**

1. The E2E suite traverses every path above on a seeded learner and fails if any step is unreachable.
2. Every flagged surface reverts cleanly: turning a flag off returns the prior behaviour with no orphaned
   rows.
3. **RBAC (F-05):** a Learner token cannot reach an admin route — the **route-matrix test** proves every
   admin route rejects a Learner token — and an admin token cannot mutate personal study state (403
   both ways, tested); admin routes are **deny-by-default**; an admin cannot read decrypted PII; every
   admin write (curriculum edit, carryover-weight change, flag toggle) appends an **audit-log** row
   carrying who / when / what.
4. The rollout gate reads its stop signal from 47's metrics rather than from a manual judgement.
5. UAT findings are recorded with an owner and a disposition; nothing is closed as "won't fix" without a
   line saying why.
6. **VER-02 (F-06):** the carryover accuracy and lag-threshold audit runs over **≥ 16 simulated weeks**
   on seeded histories and records the carryover-maths and pivot-telemetry results.
7. **VER-03 (F-06):** the route-level RBAC isolation check (no S-12B screen), the API rate-limit check
   and the audio CDN/cache latency check pass and are recorded.
8. **Staging assertion (F-07):** the staging seed test asserts zero raw PII in staging and that
   `encrypted_pii_profile` is separate from the pseudonymous `user_id`.
9. **ADR-06 clauses (F-15):** a test proves flags are evaluated at the API/router (a client-side flag
   change does not unlock a surface) and that telemetry writes are non-blocking (a slow or failing
   telemetry sink does not fail or slow the request).

**UI scope:** `UI: none new — the ErrorBoundary and consent banner come from 33.` _(Premise correction 2026-12-15: "39" was old-numbering residue — old 39 → new 33 (Observability & Production Hardening), which owns the ErrorBoundary and consent banner; see [Old to new](../epics-25-49.md#old-to-new).)_

**Dependencies:** needs 31-47 complete (35-47 plus the re-sliced gate stories now owned by 31), and 32 plus 33 shipped. **Blocks:** launch — **the only declared release gate** in epics 27-49. _(Updated 2026-12-16: 31 named — it took the moved 29-3/29-5/29-6.)_

**Close criteria:** E2E evidence, the rollback drill record, the **rollback runbook committed** in the repo (F-13), the RBAC matrix, the UAT record, the VER-02 / VER-03 records, the staging PII assertion, and Tier 1 + Tier 2 green on both apps.

## Incoming from Epic 30 (recorded 2026-12-16)

- **Design-gate browser capture + missing `design.md` (S-16 owner assignment).** Epic 30's two unowned
  residual items — the design-gate post-implementation browser capture of `/learn/goal-router` (not
  captured at Epic 30 close, recorded as a known limitation) and the missing
  `apps/frontend/src/features/goal-router/docs/design.md` (docs debt; the design spec carries the
  design record) — were assigned to this epic (Epic 30's `## Planning reconciliation`, recorded
  2026-12-15).

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
