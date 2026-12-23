---
purpose: "Release readiness — minimal RBAC, end-to-end verification across every CR/PS path, feature flags, gated rollout and rollback. Carries MVP-14, 16, 17 and VER-01..04."
status: ratified
last-verified: 2026-12-22
type: planning
epic-status: completed
dependencies: [31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47]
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
- **Role model (reconciled 2026-12-22):** `User.isAdmin` (Boolean, default false; migration
  `20261222140000_add_user_is_admin`) is the interim admin flag. Epic 48 adds `User.role` (`ADMIN` |
  `LEARNER`) as the source of truth; role `ADMIN` maps to `isAdmin` true. `isAdmin` stays as a derived
  interim flag until 48 lands. 48's first migration backfills `role` from `isAdmin`; the flag is removed
  only after the route guards read `role`. No code change.
- **End-to-end suite** across the whole chain: router → tone gate → both loops → writing → reader →
  pivot → bridge, covering the CR and PS criteria and the four skill dimensions; plus the
  guarded-route matrix test (every admin route rejects a Learner token — F-05).
- **Feature flags** for the pivot, the bridge, the writing surface and the guardrail nudges —
  **evaluated at the API/router** (enforcement is server-side; a client flag is not enforcement), and
  **telemetry is non-blocking** (async, never fails or slows a request), except `review_rating`, which is
  written inside the SRS transaction through `ActivityService.recordWithin(tx)` (epic 32
  `## Decision 2026-12-22: review_rating write path`, amended 2026-12-22) — ADR-06, F-15, recorded
  2026-12-16. The server-side flag store is Epic 34's (`epic-34.md:14`; OI-6
  `open-items-oi-1-10.md:59`) — clause 4, recorded 2026-12-16: one owner per contract; 48 owns the
  release flag keys, the cohort/override and the API/router evaluation, never a second store.
- **Launch gates VER-01..VER-04 (F-06, recorded 2026-12-16):** **VER-01** staging UAT with a Mandarin
  tutor and beta learners on HSK 1-2 alignment, prompt quality and audio pacing; **VER-02** carryover
  accuracy and lag-threshold audit — the S-11 carryover maths and the Week-4 / Month-4 pivot telemetry
  over **≥ 16 simulated weeks**; **VER-03** route-level RBAC isolation (the S-12B admin console is
  deferred — C9 — so the check is the route-level guard matrix: every admin route rejects Learner
  tokens, an admin token cannot mutate study state) plus API rate-limiting and the audio CDN/cache
  latency check; **VER-04** the gated rollout (below) and rollback drill.
- **Gated rollout:** 10% → 50% → 100% with the retention and churn baselines from 47 as the stop signal.
- **Rollback drill:** revert a flag and confirm the product returns to the prior state without data loss;
  a **1-click rollback runbook** is committed in the repo (F-13, recorded 2026-12-16), in
  `docs/guides/operations/deployment.md` §Rollback (`:482`) — the repo retired the two-layer runbook
  and `docs/runbooks/backend-rollback.md` on 2026-08-25 (`:503`); this drill supersedes that note's
  "no rehearsal" stance (recorded 2026-12-16).
- **Staging data hygiene (F-07, recorded 2026-12-16):** the staging seed carries **zero raw PII**,
  asserted at staging seed time. _(Premise corrected 2026-12-16, clause 3: the tree has no
  `UserAccount` model and no `encrypted_pii_profile` column — `User` is `id`, `email`,
  `passwordHash`, `displayName` (`apps/backend/prisma/schema.prisma:9-22`) and has no `role` column
  either, and Epic 27 closed without the F-07 split. The additive `User.role` +
  `User.encrypted_pii_profile` columns are this epic's own first-story seam; the staging assertion is
  written against them.)_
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
   `User.encrypted_pii_profile` is separate from the pseudonymous `User.id` (premise corrected
   2026-12-16, clause 3: the column is not in the tree and Epic 27 is closed, so 48 lands it).
9. **ADR-06 clauses (F-15):** a test proves flags are evaluated at the API/router (a client-side flag
   change does not unlock a surface) and that telemetry writes are non-blocking (except `review_rating`,
   where a failing write rolls the review back, `apps/backend/src/modules/review/services/__tests__/ReviewService.test.ts:615`; a slow or failing
   telemetry sink does not fail or slow the request).

_Note (owner direction, 2026-12-23): AC5 above is demoted to OPERATING, owner-run outside the epic, and is no longer an acceptance criterion of this epic. Its text is kept unchanged here; the record is in `docs/epics/epic-48/README.md` (Launch preconditions and Decisions)._

**UI scope:** `UI: none new — the ErrorBoundary and consent banner come from 33.` _(Premise correction 2026-12-15: "39" was old-numbering residue — old 39 → new 33 (Observability & Production Hardening), which owns the ErrorBoundary and consent banner; see [Old to new](../epics-25-49.md#old-to-new).)_

**Dependencies:** needs 31-47 complete, with 45 and 47 `completed` before 48 starts (owner answer 3A restated 2026-12-22; matches `scripts/epic-ready.mjs`) — **32 and 33 included** (closure clause 1's sole declared exception: the release gate assembles 31–47). **Blocks:** launch — **the only declared release gate** in epics 27-49. _(Updated 2026-12-16: wording aligned to clause 1 — "assembles 31–47 (32/33 included)"; 31 named — it took the moved 29-3/29-5/29-6.)_

**Close criteria:** E2E evidence, the rollback drill record, the **rollback runbook committed** in the repo (F-13), the RBAC matrix, the UAT record, the VER-02 / VER-03 records, the staging PII assertion, the goal-router `docs/design.md` + design-gate browser capture (Incoming from Epic 30), and Tier 1 + Tier 2 green on both apps.

## Decisions

- **Owner acknowledgement, 2026-12-22 (review_rating write path).** The owner delegated the epic 32 / epic 47
  conflict (AC1 non-blocking versus the in-transaction `review_rating` write) to the architect and accepted
  the recommendation: `review_rating` stays inside the SRS transaction through `ActivityService.recordWithin(tx)`.
  The exception is written into the flags bullet and AC9 above. Source: `docs/epics/epic-47/README.md`
  `## Owner decisions (recorded)`; decision text in epic 32 `## Decision 2026-12-22: review_rating write path`.
- **Owner acknowledgement, 2026-12-22 (role model).** The owner accepted the reconciled role model in the
  Minimal RBAC bullet (`User.isAdmin` is the interim flag; `User.role` lands in this epic, role `ADMIN` maps
  to `isAdmin` true). Source: `docs/epics/epic-47/README.md` carry-forward (f).
- **Owner acceptance, 2026-12-22 (take over open items from the epic 47 close).** The owner accepted the
  epic 47 open items below as epic 48 scope. Source: `docs/epics/epic-47/README.md` `### Open items found at
close` and its owner-move record. Epic 40 is not reopened by this entry.
  - (a) **Pivot learner-state read adapter** (47 item A). Moved to 48; epic 40 is not reopened for it. The
    adapter needs a story: **story to be planned in 48** (no story id is assigned here). _Superseded 2026-12-22: epic 47 is reopened and story 47-12 is completed (commit `ebdd835e`); epic 40 is not reopened._
  - (b) **Whole-log KPI read volume gate** (47 item B). Owner-confirmed threshold (2026-12-22, owner decision 2): p95 <= 40 s at 10^6 rows, raised from 1 s. Measured 2026-12-22: p95 29958 ms over 30 runs on 1,002,595 rows, PASS (story 47-G2; the 1 s run, p95 29829 ms, is history).
    The gate runs before the 10% step. The index stays with epic 32.
  - (c) **ADR-06 source missing** (47 item D). Epic 48 is the fallback home. The ADR-06 clause text is recorded
    in the repo (`docs/epics/epic-47/README.md`, carry-forward (q)) so AC9 does not depend on the missing
    research pack. 48 AC9 verifies those clauses.
  - (d) **Telemetry feature design doc** (47 item I). Epic 48 is the receiver, through its close criteria.
  - (e) **47 items E and F** (repo-wide `states[]` and 401 wording; backend and `docs/design.md` module count),
    as assigned to 48 by the owner. Item G (epic 40 status reconciliation) is **not** moved; the owner
    decision on it is closed by owner answer 1A (2026-12-22): roadmap row 40 set to completed to match its file.
  - (f) **Gaps from completed-with-gaps epics 45 and 47** that the "31-47 complete" rule depends on, as named
    in those epics' close records (`docs/epics/epic-45/README.md` named gaps; `docs/epics/epic-47/README.md`
    carry-forwards and open items). Carried into 48 so the release gate sees them.
  - Scope note: the items above are explicit scope items for 48. The ACs 1-9 are unchanged and not renumbered.
    Decided by owner answer 3A below: completed-with-gaps counts as complete under the "31-47 complete" rule.

  - **Close status, 2026-12-22 (close-all proposal, approved by the owner with the adjustment that both closes ride in the epic 48 pack's PR #98).** Epic 45 is `completed` and epic 47 is `completed` at this close, so the "45 and 47 `completed` before 48 starts" rule of 3A is met on those two epics. Item (a) is closed by story 47-12 (epic 47). Item (b) is the owner's 40 s threshold above. Item (c) is recorded in epic 47 (carry-forward (q)). Item (d) is closed by story 47-G6 (epic 47). Item (e): the repo-wide `states[]` and 401 wording moved out to ENH-REPO-STATES-401; the backend design doc count is corrected to 29 (story 47-G6). Item (f) is closed as recorded in the epic 45 and epic 47 READMEs. Acknowledgement recorded first in `docs/epics/epic-47/README.md` `## Owner decisions (recorded)`. The 3A wording is unchanged.
  - **Owner answers, 2026-12-22 (1A to 7A).** Acknowledgement recorded first in `docs/epics/epic-47/README.md` `## Owner decisions (recorded)`; applied here.
    - **1A, epic 40 and item G.** Roadmap row 40 set to completed to match `epic-status: completed` in `epic-40.md`. Item G of epic 47 is closed. No epic is reopened. The pivot learner-state read adapter stays with epic 48 (item (a) above).
    - **2A, epic 45 named gaps.** Epic 48 takes over the 12 named gaps in `docs/epics/epic-45/README.md` `## Named gaps`, with the status recorded there, by owner answer 2A on 2026-12-22. Epic 45 is not edited. The source section names no owner per gap; the owner is "not named in epic 45" except item 7 (pivot owner).

      1. UI wiring, guest path (`useReview.ts`). Status: closed (`87a0ba13`, `d6b0eba4`). Owner: not named in epic 45.
      2. Story 45-05 AC5, Linux binding load. Status: moved out to ENH-45-LINUX (owner decision, 2026-12-22; the `binding-linux` job was removed from CI in `293f8689`). Owner: not named in epic 45.
      3. Migrations applied to the dev database, 2026-12-21. Status: closed. Owner: not named in epic 45.
      4. Real-DB rollback test (`review-rating-rollback.test.ts`). Status: closed by story 45-G3 (2026-12-22): 1 of 1 executed on the Neon `test` branch, 0 skipped. Owner: not named in epic 45.
      5. Fitting batch driver and scheduling. Status: closed (driver `8f9de979`; scheduling by decision, 2026-12-21; the database run is story 45-G4, 2026-12-22, fitted 1 on the test branch). Owner: not named in epic 45.
      6. Node runtime (Node 24). Status: closed by CI run `51105232503` (2026-12-22; the `test` job runs Node 24 and gate 22 is green). Owner: not named in epic 45.
      7. Pivot-owner decision (`audio_spoken` predicate reads FSRS stability). Status: closed (2026-12-21). Owner: pivot owner (role named in the item, no name recorded).
      8. Name of `get_retrievability`. Status: closed by decision (2026-12-21). Owner: not named in epic 45.
      9. CI parity run (gate 22) and browser leg. Status: closed by CI run `51105232503` (gate 22) and the storybook dispatch run `51105229174` (browser leg), 2026-12-22. Owner: not named in epic 45.
      10. Design-audit count drift (KF-006). Status: closed (re-measured 2026-12-21). Owner: not named in epic 45.
      11. Three type errors in `scripts/enrich`. Status: closed (`372e10de`). Owner: not named in epic 45.
      12. `intervalDays` semantics. Status: decided (2026-12-21). Owner: not named in epic 45.

  - **3A, "31-47 complete" rule.** "31-47 complete" is restated (2026-12-22): 45 and 47 are `completed` before 48 starts. This supersedes the earlier `completed-with-gaps` wording. The gaps of epics 45 and 47 move into epic 48 (owner answer 3A, 2026-12-22).
  - **ADR-06 clause, recorded in repo** (owner answer 4A, 2026-12-22): "review_rating is written inside the SRS write transaction via ActivityService.recordWithin(tx); a failing write rolls the review back. All other telemetry is non-blocking (fire-and-forget); flags are evaluated at the API/router." Evidence: `docs/planning/epics/epic-32.md` `## Decision 2026-12-22: review_rating write path`; `apps/backend/src/modules/review/services/__tests__/ReviewService.test.ts:615` (failing `recordWithin` mock). Carry-forward (q) in `docs/epics/epic-47/README.md` is closed by this answer.
  - **Epic 41 gate (owner answer 6A, 2026-12-22).** Epic 41 must close before epic 48 starts (owner answer 6A, 2026-12-22). Epic 41 status is unchanged in this record.
  - **Pivot adapter story timing (owner answer 7A, 2026-12-22).** The pivot learner-state adapter story is planned as part of epic 48's planning, not before (owner answer 7A, 2026-12-22).

## Incoming from Epic 30 (recorded 2026-12-16)

- **Design-gate browser capture + missing `design.md` (S-16 owner assignment).** Epic 30's two unowned
  residual items — the design-gate post-implementation browser capture of `/learn/goal-router` (not
  captured at Epic 30 close, recorded as a known limitation) and the goal-router design doc `apps/frontend/src/features/goal-router/docs/design.md` (present in the tree, checked 2026-12-22; the remaining item is the design-gate browser capture) — were assigned to this epic (Epic 30's `## Planning reconciliation`, recorded
  2026-12-15). Both are 48's own deliverables (clause 1): the route exists
  (`apps/frontend/src/router/LearnRoutes.tsx:64`) and the file is absent from the feature folder;
  they are captured/written inside 48's stories and listed in its close criteria (recorded
  2026-12-16).

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

- **What are VER-01..04?** VER-01 staging UAT & pedagogical sign-off (external Mandarin tutor + beta
  learners: HSK 1–2 alignment, 15-min speaking prompts, Fast Casual audio pacing); VER-02 carryover
  accuracy & lag-threshold audit (S-11 maths + Week-4 / Month-4 pivot telemetry over simulated
  16-week histories); VER-03 load, security & RBAC penetration check (S-12B isolation, audio CDN
  caching latency, API rate-limiting); VER-04 gated production launch & rollback drill (10 → 50 →
  100% against CR, PS and Month 3–4 baselines). → research Sprint Backlog tracker `STAGE6_ITEMS`
  (dual-path requirements checklist §Launch gates).
- **RBAC scope?** Two v1 roles — Learner, Admin (Tutor reserved in `UserAccount.role` for Mid-Size);
  deny-by-default; separation at the API boundary `/bridge/*` vs `/admin/*`; `/admin/curriculum/`,
  `/admin/flags/`, `/admin/telemetry/*` require `role == 'admin'`; Admin edits tags and flag
  cohorts, with zero API surface to read decrypted PII or mutate personal SRS. → research Stage 4
  Access Control §2–§3.2; MVP-14.
- **Audit log?** "Every FeatureFlag toggle or LanguageItem tag update records `updated_by_admin_id`
  and a timestamp" (research Stage 4 Access Control §3.2); MVP-14 adds carryover-weight changes to
  the same immutable trail.
- **Flags, keys and store?** `FeatureFlag` = `flag_key`, `is_enabled`, `rollout_cohort`,
  `updated_by_admin_id`; the pack's keys are `month4_pivot_enabled`, `path_switcher_enabled`, and
  MVP-17 names flags for pivot, bridge and guardrail nudges (no research key for the writing
  surface). Store owner is Epic 34 (`epic-34.md:14`, OI-6 `open-items-oi-1-10.md:59`). → research
  Stage 4 Unified Schema §5.2.
- **Rollout + rollback mechanics?** Flags deploy disabled or scoped to internal QA/pilot cohorts;
  rollback = toggle the offending flag off (zero-downtime behavioural rollback) or CD rollback to the
  prior immutable container artifact, "rehearsed in staging prior to launch". → research Stage 4
  IaC §5.1; ADR-06 (flag evaluation at API/router, async telemetry).
- **Where does the runbook live?** `docs/guides/operations/deployment.md` §Rollback (`:482`);
  `docs/runbooks/` does not exist (retired 2026-08-25, `:503`). The repo's "no rehearsal" note is
  superseded by VER-04's drill (Boundary correction).
- **What do the load/rate-limit/audio checks run against?** `express-rate-limit` configs
  (`apps/backend/src/nest/rate-limit.config.ts`), artillery harness
  (`apps/backend/scripts/loadTest.yml`), GCS audio signed URLs + `AudioPathCache`
  (`apps/backend/src/modules/audio/services/`). No CDN exists in the tree — the check measures the
  existing signed-URL/cache path.
- **Is there a `UserAccount.encrypted_pii_profile`?** No — `User` is `id`, `email`, `passwordHash`,
  `displayName` (`apps/backend/prisma/schema.prisma:9-22`), no `role` column; the seed uses
  `test@example.com` / `demo@example.com` (`apps/backend/prisma/seed.ts:500-516`). 48 lands the
  columns (Boundary correction, clause 3).
- **MVP-16's "mobile touch targets; zero P0/P1 defects"?** Touch targets ≥44×44px
  (`docs/guides/design/design-reasoning.md:389`); the P0/P1 count is recorded on the UAT record.
- **Does 48's dependency line match clause 1?** Yes after alignment — clause 1: "sole declared
  exception: Epic 48 (release readiness) assembles 31–47 (32/33 included)". No other epic claims
  the exception; the others only say "48 is the release gate".
- **Does anything else depend on 48's own deliverables?** No — 48 is last in the closing order; 47
  feeds its stop signal and 33 its ErrorBoundary/consent banner.

**Owner-only decisions:**

- **Who is the external Mandarin tutor + beta learners for VER-01, and when?** Recommended default:
  owner names one tutor and 3–5 beta learners; if none by BR, record an owner-run UAT and hold the
  tutor sign-off as the 10% launch precondition.
- **Numeric rollout stop signal (10% → 50% → 100%)?** Recommended default: hard stop on any failed
  CR/PS compliance row; hold at 50% if the cohort's week-1 retention is below the recorded baseline;
  the floor itself is the owner's call (research gives no benchmark).
- **Cohort percentage or per-learner override?** Research has `rollout_cohort` only. Recommended
  default: cohort percentage for the rollout plus a named QA/UAT allow-list of learners.
- **Does an Admin role exist at launch, and who holds it?** Recommended default: yes — one
  seed-provisioned owner/admin account, no self-registration, no console UI (C9).
- **CDN for audio before VER-03?** Recommended default: no — test the existing signed-URL/cache
  path; a CDN is a post-v1 cost decision.
- **Keep the F-07 PII split or narrow the staging assertion?** Recommended default: 48's first
  migration lands `User.role` + `User.encrypted_pii_profile`; the staging test fails on any raw PII.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
