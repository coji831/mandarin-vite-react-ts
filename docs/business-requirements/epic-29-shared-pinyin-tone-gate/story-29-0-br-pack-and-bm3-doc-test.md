---
purpose: "Story 29.0 — Slice 0 docs/spec pack and the BM-3 wording doc test; the only Slice 0 work permitted before 34 → 31 → Q11"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 29.0: Slice 0 — BR Pack, Design Spec and BM-3 Doc Test

**Last Updated:** December 15, 2026

## Description

**As a** documentation owner,
**I want** the Epic 29 business requirements, implementation spec and a BM-3 wording doc test in the
repository,
**So that** the gate's scope is reviewable before implementation and the locked BM-3 rule cannot drift
silently.

## Business Value

Epic 29's scorer chain (**34 → 31 → Q11**) is still unbuilt: Epic 31 is the scorer and is product-gated
on Q11; Epic 34 owns the quota substrate. When Slice 0 was written (2026-12-14) no tone-gate code,
schema field, route, guard, threshold or 20-item minimal-pair dataset existed in the tree, so the only
work that could proceed then was documentation and specification. The owner proceed decision later on
2026-12-14 scoped completion to the non-scorer stories 29-0/29-1/29-2/29-4 (all landed); 29-3/29-5
remain blocked on the scorer chain.

This story delivers that Slice 0 pack: the epic BR README, one story file per story with an AC and a
status, the mirrored implementation docs sharing the same file names, the design spec materialised
from the architect's plan, and the corrections applied to the binding epic text
([epic-29.md](../../planning/epics/epic-29.md)). It also records the BM-3 doc test — because BM-3 is
already LOCKED at [business-model.md:147](../../business/business-model.md) (owner-approved
2026-12-12), AC5 reduces from "BM-3 in the same commit" to a test asserting the gate's wording matches
the locked rule text at line 147.

**Owner proceed decision (2026-12-14).** The owner approved the User Preview Gate and directed
implementing the non-scorer stories in order with one commit per story — **29-0 → 29-1 → 29-2 → 29-4**.
The 34 → 31 → Q11 blocker remains for 29-3 (scorer orchestrator) and 29-5 (guest attempt budget);
29-6/29-7 stay untouched (M2). The owner also fixed the threshold (`TONE_GATE_MIN_CORRECT_PAIRS = 16`
of 20), dataset ownership (`ToneGateDrill` + `content/seed/phase2/tone-gate-drills.json`), guest token
(HttpOnly `toneGateToken`, signed `{ scope: "tone_gate", env }`, TTL 24 h) and route constants
(`toneGateDrills`, `toneGateStatus`, `toneGateAttempts`).

## Acceptance Criteria

- [x] The BR pack exists at `docs/business-requirements/epic-29-shared-pinyin-tone-gate/` (README plus
      one story file per story) and the mirrored implementation docs exist at
      `docs/issue-implementation/epic-29-shared-pinyin-tone-gate/` with the same file basenames.
      _Verify: directory listing; each story README link resolves._
- [x] Every story carries an AC and a status from the epic vocabulary (`planned`), and no story is
      marked `completed` while the 34 → 31 → Q11 blocker stands. _Verify: front-matter `status:` and
      the `Implementation Status` line of every story._ (Owner proceed decision 2026-12-14 scopes
      implementation to the non-scorer stories 29-0/29-1/29-2/29-4; 29-0/29-1/29-2 are `completed`
      (29-1/29-2 DB-verified on the Neon dev branch 2026-12-14), 29-4 is `in-progress` only for the
      cross-epic items (AC2 queue half → Epics 35/38; AC3 issuance-on-pass → Story 29-3), and
      29-3/29-5/29-6/29-7 remain `planned`.) _(Corrected 2026-12-15: 29-4 is now `completed` for its
      delivered scope after the 2026-12-15 re-slice — AC2 queue half → Epics 35/38; AC3
      issuance-on-pass → Story 29-3; 29-3/29-5/29-6/29-7 remain `planned`.)_
- [x] `design-spec.md` materialises the architect's plan: dependency verdict WAIT, wizard/focus brief,
      confirmed component composition, states, a11y, ownership boundaries and open owner decisions as
      TBD. _Verify: read the file against the architect plan sections._
- [x] A Vitest doc test asserts the gate wording in the BR/epic matches the locked BM-3 text at
      `docs/business/business-model.md:147` (line 147 is canonical; the change-log rows at lines 20 and
      258 are not the rule text). _Verify: the test fails if BM-3's wording changes._ **Delivered
      2026-12-14:** `apps/backend/scripts/__tests__/bm3-tone-gate-wording.test.ts` (6 tests passed).
- [x] The premise corrections are applied to `docs/planning/epics/epic-29.md`: scorer is **31** (not 36);
      Blocks = 30, 35, 38 direct with 36/37/39 transitive; milestones M1 Gate engine and M2 Gate surface
      added; AC5 reduced to the doc test against locked BM-3; Epic 29 owns the 20-item minimal-pair
      dataset; the spine "gap Tier 1" pointer is replaced by the confirmed component list;
      `last-verified` bumped to 2026-12-14 with status kept `ratified`.
      _Verify: read the edited epic file; grep for `36` in the dependency/AC context._
      _(Premise correction 2026-12-15: Blocks = **35 and 38 direct**, 36/39 transitive via 35; 30 is
      post-gate sequencing only — not an authorization dependency — and 37 is not blocked via 30.)_
- [x] Every open owner decision is captured as TBD with no invented value: threshold value, `3+3`
      sub-budget semantics, guest token TTL/persistence, route path/position, dataset ownership
      sign-off, route-level guard placement in Epics 35/38 (the adoption contract is recorded in each
      epic's `Incoming from Epic 29` section, 2026-12-14), `Stepper` reconciliation, local component
      registration, and whether spine `Stepper` joins the shared barrel. _Verify: the open-decisions
      list in the BR README and design spec._ (Owner decisions of 2026-12-14 resolved all of them:
      threshold, dataset ownership, guest token, route/API, `3+3` semantics, guard placement, and the
      design-gate resolutions — `ProgressBar` over `Stepper`, shared-component stories only, no local
      component registration, `provenance: none`; no owner TBDs remain.)

## Business Rules

1. **The dependency verdict is WAIT.** No story may carry implementation while 34 → 31 → Q11 are not
   green.
2. **BM-3 is canonical at `business-model.md:147`.** The change-log rows (`:20`, `:258`) and the summary
   bullet (`:182`) are not the rule text the doc test compares against.
3. **Docs only.** This story writes documentation and the BM-3 doc test; it writes no production code,
   schema, route or UI.
4. **Nothing is invented.** Every path, name, count and endpoint in the pack is verified against the
   tree; no endpoint is documented that is not in `ROUTE_PATTERNS`.

## Related Issues

- **Epic 29: Shared Pinyin & Tone Gate** _(link to [`README.md`](README.md))_ (Parent)
- **Story 29.7: Epic 29 Verification Artifact** _(link to [`story-29-7-verification-artifact.md`](story-29-7-verification-artifact.md))_ (Consumer — records the BM-3 doc assertion)
- **Story 29.2: `toneGatePassed` Field and `GATE_THRESHOLDS`** _(link to [`story-29-2-tone-gate-field-and-thresholds.md`](story-29-2-tone-gate-field-and-thresholds.md))_ (Consumer — threshold decision recorded here)
- **Epic 28: HSK 1–2 + Top 200 Dataset** _(link to [`../epic-28-hsk-dataset/README.md`](../epic-28-hsk-dataset/README.md))_ (Related — never built the tone-pair dataset)

## Implementation Status

- **Status**: completed
- **PR**: #71
- **Merge Date**: 2026-12-15
- **Key Commit**: 7405e67d — `test(story-29-0): assert gate wording matches locked BM-3`
