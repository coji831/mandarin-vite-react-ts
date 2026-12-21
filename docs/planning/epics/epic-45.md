---
purpose: "FSRS Deep Modeling: `srs-core` + Fitting"
status: ratified
last-verified: 2026-12-16
type: planning
epic-status: completed-with-gaps
dependencies: [27, 32]
---

# Epic 45 — FSRS Deep Modeling: `srs-core` + Fitting _(T2.1 + T2.2)_ _(Tier 2)_

**Goal:** Stand up the shared FSRS engine (`@mandarin/srs-core`, pinned ts-fsrs v5.4.1) with FE+BE parity, then add per-user parameter fitting — replacing interval-doubling with FSRS-6.

**Boundary — IN:**

- **M1 (T2.1):** `packages/srs-core` wrapping pinned `ts-fsrs` v5.4.1 (FSRS-6, MIT); consumed by FE guest store + BE; 4-state vocabulary (T14); `UserSrsParams` (`fsrsVersion`, `requestRetention` 0.85–0.90 — T13); **T16 parity test** (exact-equality on fixed deterministic fixtures, server-anchored `now`, CI on every bump).
- **M2 (T2.2):** per-user FSRS parameter fitting (monthly or when review count doubles), reusing ts-fsrs + Rust optimizer binding (no from-scratch fitter); harvests `review_rating` events (32) before TTL.

**Boundary — NON-GOALS (OUT):** IRT/HLR adaptive difficulty (T2.3) → not v1; leech modeling beyond v0 rule (T2.4) → not v1; FSRS-7 thin fork → only if product-required (T11); AI-side fine-tuning → deferred with the dropped eval-harness epic (A35 — old 35; not new 35, which is the Standard HSK Loop). _(Premise correction 2026-12-15: "review_rating events (38)" was old-numbering residue — old 38 → new 32 (ActivityEvent substrate); "AI-side fine-tuning → 35" pointed at old 35 (eval harness, dropped/deferred by A35, `epics-25-49.md`). New 35 is the Standard HSK Loop; see [Old to new](../epics-25-49.md#old-to-new).)_

**Rough AC (5):**

1. Pkg: `srs-core` pins ts-fsrs v5.4.1; exposes `repeat/next/get_retrievability/rollback`; consumed by FE + BE.
2. Pkg: T16 parity — identical fixtures produce identical output on FE + BE (CI on every `srs-core` bump).
3. BE: `UserSrsParams` (`fsrsVersion`, `requestRetention`) persisted + read on schedule.
4. BE: FSRS scheduling replaces interval-doubling on `SrsCardState` (4-state); lapses tracked (T19).
5. BE: fitting job consumes `review_rating` events (32) + runs the optimizer binding; params persisted per user.

**UI scope:** `UI: none` (engine + params; no user-facing surface v1).

**Dependencies:** needs 27 (`SrsCardState` schema and write path) and 32 (`review_rating` events for fitting). **Blocks:** 48 (release gate).

**Close criteria:** package BR/impl + parity-test artifact; Tier 1 + Tier 2 (full suite incl. the CI parity gate); verification artifact with bit-identical parity evidence.

## Amendments in force (BR)

- **A34 — no amendment; build on FSRS-6** (`epics-25-49.md#2026-audit-amendments-po--designer-2026-10-26`):
  FSRS-6 is **21 parameters with trainable decay**; pin `ts-fsrs` v5.4.1 (MIT), not `py-fsrs`
  (`feature-validation-2026.md:51`). FSRS-7 is real (8 optimizable params, fractional intervals) but
  not product-required — reserved fork only (T11). The live interval-doubling is what this epic
  replaces (see pre-answers).

## Closure notes (recorded 2026-12-16)

- **T16 parity fixture — owner 45 (clause 4).** The FE↔BE parity test and its fixed deterministic
  fixtures live in `packages/srs-core` and are this epic's AC2. Epic 32's AC4 cites the same T16 for
  its own `review_rating` server-time anchor only; 32 closes before 45 and needs no artefact from this
  epic (the "parity fixture" wording in `epic-32.md:21,33` is a 32-side edit, recommended).
- **Seam contracts (clause 3).** `UserSrsParams` and the new package `packages/srs-core`
  (`@mandarin/srs-core`) are this epic's own artefacts; both land as the epic's first story.
- **Dependencies are earlier-closing (clause 2).** 27 (shipped: `SrsCardState` + the `ReviewService`
  write path) and 32 (planned, closes first: `review_rating` events). No edge to 43/44. **Blocks:** 48.

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

- **Engine and pin?** FSRS-6 via pinned `ts-fsrs` v5.4.1 (MIT; the Anki default SRS); not `py-fsrs`;
  FSRS-7 not required → reserved fork only (T11) → `feature-validation-2026.md:51`;
  `research-findings-2026.md:38,222`; A34.
- **Retention range?** Desired retention 0.85–0.90 (T13) → `research-findings-2026.md:212`; the exact
  default is Owner-only.
- **What is the optimizer binding?** `@open-spaced-repetition/binding` (Rust optimizer, repo confirmed
  active 2026) → `feature-validation-2026.md:74`; fitting inputs = `review_rating` events (32) +
  `UserSrsParams` (T7/T13) + the pinned `ts-fsrs`.
- **When does fitting run?** "Monthly or when review count doubles" (Boundary IN); research adds the
  floor — Anki's Optimize needs ~400 reviews before it beats defaults → `research-findings-2026.md:212`.
  So: no fit under ~400 reviews; then monthly or at a doubling.
- **What is being replaced?** The live interval-doubling in `ReviewService.recordRating`
  (`apps/backend/src/modules/review/services/ReviewService.ts:439`: again = 1 d, good = ×2, easy = ×3,
  cap `MAX_INTERVAL` 60) which writes through `reviewRepository` to `SrsCardState`. The 4-state
  `SrsState` enum is already in the schema (`schema.prisma:422`).
- **Is T19 (`lapses`) already landed?** Yes — `SrsCardState.lapses Int @default(0)` is in the schema
  (`schema.prisma:442`); AC4 means the scheduler writes it from `ts-fsrs` `Card.lapses`.
- **Which FE store consumes `srs-core`?** The guest review source —
  `apps/frontend/src/features/review/services/guestReviewSource.ts` (in-memory, session-local, "no
  scheduling" today) via `apps/frontend/src/features/review/hooks/useReview.ts`; srs-core schedules
  in-session there and persists nothing for guests (BM-1: persistence is the only lock,
  `business-model.md:63`).
- **Package name and workspace?** `packages/srs-core` → `@mandarin/srs-core`; `packages/*` is already a
  workspace glob (`package.json:6-9`), siblings `@mandarin/shared-types`, `@mandarin/shared-constants`.
- **Does `UserSrsParams` exist?** No — none of `ActivityEvent`/`UserSrsParams`/`AICallLog` exist yet
  (`feature-validation-2026.md:37`); 45 owns the Prisma model + migration as its first story (clause 3).
- **What does `UserSrsParams` hold?** `fsrsVersion`, `requestRetention` (T13) → `feature-inventory.md:119`
  (row D8, T7/T13) plus the FSRS-6 weight vector (A34).
- **What about `review_rating` events?** Owner 32 (`epic-32.md:12,21`), written same-tx with the
  `SrsCardState` write; 45's fitting job reads them (fixture events in tests, clause 5).

**Owner-only decisions:**

- **Default `requestRetention`** inside the locked 0.85–0.90 band — recommended default: 0.90.
- **The `Hard` rating**: the live UI/API expose three (`again|good|easy`, `ReviewService.ts:407`;
  `Button.tsx:34-73`), FSRS-6 grades on four — recommended default: keep the three shipped buttons and
  never emit `Hard` (45's UI scope is none).
- **Initial weights before the first fit** — recommended default: one shared default-parameter set in
  `srs-core`; a per-user row is written only after a fit (or when the learner changes retention).

---

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
