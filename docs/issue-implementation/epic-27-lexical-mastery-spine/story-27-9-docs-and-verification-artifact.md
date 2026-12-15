---
purpose: "Implementation record for story 27.9 — the as-built record and the verification artifact"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 27-9: Docs and Verification Artifact

> **BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-9-docs-and-verification-artifact.md`](../../business-requirements/epic-27-lexical-mastery-spine/story-27-9-docs-and-verification-artifact.md)
> **Last Updated:** December 15, 2026
> **Status:** Completed (BR 27-9 AC5 corrected 2026-12-15: PR/Merge/Key Commit `TBD` carried at close)

## Technical Scope

No production code. The epic's evidence, collected as command output rather than restated claims.

**Files:**

- `verification-artifacts/epic-27-lexical-mastery-spine.md` — **NEW** (gitignored): every reading with its source
- `docs/issue-implementation/epic-27-lexical-mastery-spine/*` — update: story records, close table, gate table
- `docs/business-requirements/epic-27-lexical-mastery-spine/*` — update: AC boxes, statuses, dates

## Implementation Details

The artifact records, each with the command or query behind it:

| Reading               | Value                                                                         |
| --------------------- | ----------------------------------------------------------------------------- |
| Migrations applied    | 4 (`skill_dimension`, `learner_track`, `word_hsk_composite_pk`, `study_tags`) |
| `NULLS NOT DISTINCT`  | duplicate `null` insert → **P2002**; second dimension coexists                |
| Four dimensions       | audio leaves recognition's counts/interval/date unchanged                     |
| Projection parity     | stored `CharacterProgress` == `recomputeCharacterProgress(rows)`              |
| Word count at L6 / L9 | 5,400 / 11,000 (was 17,034 at L6)                                             |
| Junction rows         | 11,042 = 10,943 distinct + 99 multi-level; 白 → L1+L3                         |
| Study tags            | 100 handwriting (0 outside L1–2) / 200 ranks / 100 anchors                    |
| Character labels      | 2,971 vs the 3,088 ceiling → 117 short, carried forward                       |
| Primary source        | not opened; secondary table only, stated as such                              |

## Architecture Integration

This story changes no code. It exists so epic 28 does not re-derive the junction arithmetic, epic 36 does not
rediscover the 117-character gap, and epic 46 does not re-measure the count series.

## Technical Challenges & Solutions

None of note.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no route touched
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

No new tests. Gate 13 ran at close: every AC's verifier executed at least once during stories 27.1–27.8 and is
named in that story's record; `check:doc-links` reports 0 new breaks and `check:system-map` passes after
regeneration.
