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
  feature flags. **No admin console screen** (the pack's S-12B); tagging is seed data and flags are
  config, so the surface waits for a second human who needs it.
- **End-to-end suite** across the whole chain: router → tone gate → both loops → writing → reader →
  pivot → bridge, covering the CR and PS criteria and the four skill dimensions.
- **Feature flags** for the pivot, the bridge, the writing surface and the guardrail nudges — server-side
  store, per-learner override.
- **Gated rollout:** 10% → 50% → 100% with the retention and churn baselines from 47 as the stop signal.
- **Rollback drill:** revert a flag and confirm the product returns to the prior state without data loss.
- **UAT** with a Mandarin tutor and beta learners on HSK 1-2 alignment, prompt quality and audio pacing.

**Boundary — NON-GOALS (OUT):** an admin console; tutor portal; multi-tenant or SSO; a second
environment tier; 60 fps stroke validation (post-v1).

**Rough AC (5):**

1. The E2E suite traverses every path above on a seeded learner and fails if any step is unreachable.
2. Every flagged surface reverts cleanly: turning a flag off returns the prior behaviour with no orphaned
   rows.
3. A learner token cannot reach an admin route, and an admin token cannot mutate personal study state
   (403 both ways, tested).
4. The rollout gate reads its stop signal from 47's metrics rather than from a manual judgement.
5. UAT findings are recorded with an owner and a disposition; nothing is closed as "won't fix" without a
   line saying why.

**UI scope:** `UI: none new — the ErrorBoundary and consent banner come from 33.` _(Premise correction 2026-12-15: "39" was old-numbering residue — old 39 → new 33 (Observability & Production Hardening), which owns the ErrorBoundary and consent banner; see [Old to new](../epics-25-49.md#old-to-new).)_

**Dependencies:** needs 31-47 complete (35-47 plus the re-sliced gate stories now owned by 31), and 32 plus 33 shipped. **Blocks:** launch — **the only declared release gate** in epics 27-49. _(Updated 2026-12-16: 31 named — it took the moved 29-3/29-5/29-6.)_

**Close criteria:** E2E evidence, the rollback drill record, the RBAC matrix, the UAT record, and Tier 1 +
Tier 2 green on both apps.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
