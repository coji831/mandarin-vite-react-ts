---
purpose: "Implementation record for story 29.0 — the Slice 0 BR/implementation pack, design spec and the BM-3 wording doc test"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 29-0: Slice 0 — BR Pack, Design Spec and BM-3 Doc Test

> **BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/story-29-0-br-pack-and-bm3-doc-test.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/story-29-0-br-pack-and-bm3-doc-test.md)
> **Last Updated:** December 15, 2026
> **Status:** completed — documentation delivered 2026-12-14; BM-3 doc test delivered 2026-12-14

## Technical Scope

Slice 0 is documentation and specification only: the Epic 29 BR pack, the mirrored implementation
docs sharing the same file names, the design spec materialised from the architect's plan, and the
premise corrections applied to `docs/planning/epics/epic-29.md`. The one engineering deliverable is a
Vitest doc test asserting the gate wording matches the locked BM-3 rule text at
`docs/business/business-model.md:147`. No production code, schema, migration, route or UI is touched.

**Files:**

- `docs/business-requirements/epic-29-shared-pinyin-tone-gate/README.md` — **NEW**: epic BR
- `docs/business-requirements/epic-29-shared-pinyin-tone-gate/story-29-0-…` through
  `story-29-7-verification-artifact.md` — **NEW**: one BR story file per story
- `docs/issue-implementation/epic-29-shared-pinyin-tone-gate/README.md` — **NEW**: epic implementation spec
- `docs/issue-implementation/epic-29-shared-pinyin-tone-gate/design-spec.md` — **NEW**: design brief,
  component composition, states, a11y, open decisions
- `docs/issue-implementation/epic-29-shared-pinyin-tone-gate/story-29-0-…` through
  `story-29-7-verification-artifact.md` — **NEW**: paired implementation story files
- `docs/planning/epics/epic-29.md` — update: premise corrections, milestones, `last-verified` bump
- `docs/business-requirements/README.md`, `docs/issue-implementation/README.md` — update: Epic 29 row
- `docs/README.md`, `docs/coverage.md` — regenerated via `npm run generate:system-map` (the Epic 29
  leaves are excluded by generator design, `scripts/generate-system-map.mjs:146,153`)
- `apps/backend/scripts/__tests__/bm3-tone-gate-wording.test.ts` — **NEW**: the BM-3 wording doc test
  (6 tests), the one Slice 0 engineering deliverable

### Owner proceed decision (2026-12-14)

The owner approved the User Preview Gate and directed implementing the non-scorer stories in order,
one commit per story: **29-0 → 29-1 → 29-2 → 29-4**. The 34 → 31 → Q11 blocker remains for 29-3 and
29-5; 29-6/29-7 stay untouched. Owner-approved decisions recorded for the implementation stories:

- Threshold: `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16` (16 of 20 = 80%); pass =
  `correctPairs >= threshold` (Story 29-2).
- Dataset ownership: Epic 29 owns `content/seed/phase2/tone-gate-drills.json` (`gate-01`…`gate-20`),
  Prisma `ToneGateDrill`, inert with no scoring fields (Story 29-1).
- Guest token: HttpOnly cookie `toneGateToken`; signed claims `{ scope: "tone_gate", env }`; TTL 24 h
  (`TONE_GATE_TOKEN_TTL_SECONDS = 86400`); SameSite=Lax, Secure outside dev (Story 29-4).
- Routes: `ROUTE_PATTERNS.toneGateDrills = "/v1/tone-gate/drills"` (GET, public); `toneGateStatus =
"/v1/tone-gate/status"` (GET, OptionalAuthGuard); `toneGateAttempts = "/v1/tone-gate/attempts"`
  (POST, OptionalAuthGuard — Story 29-3, not now).
- Shared `PhaseGate` type: optional additive fields `track?: string | null`,
  `toneGatePassed?: boolean`, `toneGatePassedAt?: string | null`; `isPhaseGate` unchanged.

## Implementation Details

### What the BM-3 doc test asserts

The test compares the gate wording used by Epic 29's docs against the canonical BM-3 rule row at
`docs/business/business-model.md:147` (LOCKED, owner-approved 2026-12-12). Line 147 is the rule text;
the change-log rows at `:20` and `:258` repeat a shorter summary and are not the comparison target.

The locked wording requires the test to fail if any of these BM-3 elements drifts:

| BM-3 element       | Locked wording (from `business-model.md:147`)                                                                              |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Prerequisite scope | "the shared Pinyin and tone-pair module must be completed before track-specific study queues open"                         |
| Not a wall         | "It is **not a content wall and not a paid wall** — every visitor, guest included, may pass it, and no payment unlocks it" |
| L2 unchanged       | "L2's prohibition on phase and progression walls is **unchanged**"                                                         |
| Enforcement        | "server-side (`tone_gate_passed` on the learner record), never a client flag"                                              |
| Consequence        | "A gate that measures nothing is worse than no gate — it ships with the ASR tone-pair scorer, not before"                  |

### Premise corrections applied to the ruling epic text

- Scorer is **31** (not 36) at the WAIT line and in AC2.
- Blocks: **35 and 38 direct**; 36/39 transitive via 35; **30 is post-gate sequencing only** (not an authorization dependency — the router is unguarded), and 37 is not blocked via 30. _(Premise correction 2026-12-15: was "30, 35, 38 direct; 36/37/39 transitive (36/39 via 35; 37 via 30)".)_
- Milestones **M1 Gate engine** and **M2 Gate surface** added (roadmap `epics-25-49.md:70`).
- AC5 reduced to the doc test against locked BM-3.
- Epic 29 owns the 20-item minimal-pair dataset.
- The "spine topic gap Tier 1" pointer replaced by the confirmed component list from
  [design-spec.md](design-spec.md).
- `last-verified: 2026-12-14`; status stays `ratified`.

## Architecture Integration

```
docs/planning/epics/epic-29.md  ──corrected──►  BR pack ──mirrors──►  implementation docs + design spec
                                                     │
                                                     └─► BM-3 doc test compares wording with
                                                         docs/business/business-model.md:147
```

The pack follows the template set in `docs/templates/` and the phase skills
`.github/skills/phase-business-requirements/SKILL.md` and `.github/skills/workflow/SKILL.md`. The
system map is regenerated (`npm run generate:system-map`), never hand-edited; the generator includes
only the area-index READMEs and the `epic-(24|41)` READMEs (`scripts/generate-system-map.mjs:146,153`),
so the Epic 29 BR/IMP leaves and design-spec are excluded by design.

## Technical Challenges & Solutions

**Problem:** AC5 originally required BM-3 to land in the same commit as the epic, but BM-3 is already
LOCKED at `business-model.md:147` (owner-approved 2026-12-12). Requiring a same-commit edit would
risk editing a locked rule or duplicating it.
**Solution:** reduce AC5 to a doc test that asserts the gate wording matches the locked rule text at
line 147; note that the change-log rows (`:20`, `:258`) use a shorter wording and are not canonical.

**Problem:** the binding epic named Epic 36 as the scorer and listed only `Blocks: 35 and 38`, while
Epic 36 is the Writing Practice Surface and the roadmap/other epics name 31 as the scorer and 30/35/38
as dependents. **Solution:** corrected `epic-29.md` before writing the pack (31; 30/35/38 direct plus
36/37/39 transitive) and recorded the corrections in the design spec's premise table.

**Problem:** the `TonePair` model holds only 6 sandhi reference rows and Epic 28 never built the
20-drill set the epic assumed. **Solution:** assign the 20-item minimal-pair dataset to Epic 29
(Story 29.1) as inert reference data; owner sign-off recorded 2026-12-14 (`ToneGateDrill` +
`content/seed/phase2/tone-gate-drills.json`, `gate-01`…`gate-20`; landed in 29-1).

### Doc Truth-Check

Re-verified 2026-12-14 after the review fixes:

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — when Slice 0 was written no tone-gate/scoring/study endpoint existed and the pack
      documented none as new. Re-verified 2026-12-14 after 29-1/29-4 landed:
      `ROUTE_PATTERNS` has `toneGateDrills: "/v1/tone-gate/drills"` (`:36`, GET, public) and
      `toneGateStatus: "/v1/tone-gate/status"` (`:37`, GET, `OptionalAuthGuard`), plus
      `progressionPhaseGate`, `progressionGates`, `foundationsPinyinTones` and `quizSandhiDrill`;
      `toneGateAttempts` is not yet declared (29-3 decision); no scoring or study key
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (15 modules at
      Slice 0) and `apps/frontend/src/features/` (15 features). Re-verified 2026-12-14 after 29-1:
      directory listings = 16 backend modules (including `tone-gate`) and 15 frontend features
      (2026-12-14 snapshot; 17 modules / 16 features on 2026-12-15)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code —
      `TonePair` is Postgres via `FoundationsService.getPinyinTonesPool`; 6 rows seeded from
      `content/seed/phase2/tone-pairs.json`. Re-verified 2026-12-14: `getPinyinTonesPool` reads via
      `prisma` and the seed file holds 6 rows
- [x] All relative markdown links resolve. Re-verified 2026-12-14: `npm run check:doc-links` exit 0
      (0 new breaks; no Epic 29 entry in `.github/doc-links-baseline.json`)
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-14; re-verified 2026-12-15 (Epic 27–30 reconciliation pass — date still current)

## Testing Implementation

The BM-3 doc test is delivered at `apps/backend/scripts/__tests__/bm3-tone-gate-wording.test.ts`.
It reads `docs/business/business-model.md` (line 147, the canonical locked BM-3 row), the BR pack
README, this implementation doc's five-element table and `docs/planning/epics/epic-29.md`, and fails
when any of the five elements drifts (two negative tests mutate the canonical line and the BR quote to
prove the failure path). The documentation checks below were re-run on 2026-12-14 after the review
fixes; the exact command results are recorded. No test result is claimed for unimplemented code.

| Check                            | Result                                                                                                                                                                                                                                         |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BM-3 doc test (Vitest)           | `npx vitest run scripts/__tests__/bm3-tone-gate-wording.test.ts` (from `apps/backend`) → 1 file, 6 tests passed, exit 0 (2026-12-14)                                                                                                           |
| `npm run check:doc-links`        | exit 0 — 706 markdown files scanned; 128 current · 128 baseline · 0 new · 0 stale (48 files with pre-existing pinned breaks, none from Epic 29)                                                                                                |
| `npm run check:registry-stories` | exit 0 — 46 components (39 shared, 7 feature skipped); all 39 shared components PASS the storybook contract                                                                                                                                    |
| `npm run check:page-inventory`   | exit 0 — 20 entries, 18 conforms, 2 diverges (pre-existing `/learn`, `/learn/basic`), 0 failed (2026-12-14 snapshot; 21 entries, 19 conforms, 2 diverges on 2026-12-15)                                                                        |
| `npm run generate:system-map`    | exit 0 — emit complete (`docs/README.md` 461 lines, `docs/coverage.md` 313 lines; re-measured 2026-12-14 after coverage follow-up `a7025aa` + KB row); Epic 29 leaves excluded by generator design (`scripts/generate-system-map.mjs:146,153`) |
| `npm run check:system-map`       | exit 0 — `System map CHECK PASS — docs/README.md + docs/coverage.md match sources`; no linkage/count-truth findings                                                                                                                            |
| Epic 29 implementation tests     | not run for 29-3/29-5/29-6/29-7 — still blocked/out of scope; 29-0/29-1/29-2/29-4 tests recorded in their own story docs                                                                                                                       |

## Implementation Status

- **Status**: completed
- **PR**: #71
- **Merge Date**: 2026-12-15
- **Key Commit**: 7405e67d — `test(story-29-0): assert gate wording matches locked BM-3`

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR; Key Commit is backfilled
> from git history.
