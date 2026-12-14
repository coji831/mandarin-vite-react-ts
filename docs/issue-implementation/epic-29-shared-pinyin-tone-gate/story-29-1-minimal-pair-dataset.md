---
purpose: "Implementation spec for story 29.1 — the 20-item minimal-pair drill dataset owned by Epic 29, separate from the 6 sandhi TonePair rows"
status: in-progress
last-verified: 2026-12-14
type: story
---

# Implementation 29-1: 20-Item Minimal-Pair Drill Dataset

> **BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/story-29-1-minimal-pair-dataset.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/story-29-1-minimal-pair-dataset.md)
> **Last Updated:** December 14, 2026
> **Status:** in-progress — owner-approved 2026-12-14 (dataset ownership + content authorship); seed file, manifest, model and endpoint landed; remaining: seeded-table count = 20 (AC1) and seed idempotency (AC4) require a seeded test database

## Technical Scope

Author and seed a 20-item minimal-pair tone-pair drill dataset as inert reference data. The tree today
holds only the **6** sandhi reference rows in `TonePair` (`apps/backend/prisma/schema.prisma:177-187`,
seeded from `content/seed/phase2/tone-pairs.json`, `pair-1`…`pair-6`), which have no drill, score or
audio fields. No 20-item minimal-pair dataset or drill model exists. This story adds the dataset and
its seed path; it adds no scoring, pass or validation logic.

**Files:**

- `content/seed/phase2/tone-gate-drills.json` — **NEW**: exactly 20 items `gate-01`…`gate-20`
  (two-syllable minimal pairs, tone contrast per syllable, audio reference; no scoring fields)
- `content/seed/manifest.json` — update via `npm run db:checksum --workspace=@mandarin/backend`:
  `phase2["tone-gate-drills.json"] = { entries: 20, sha256 }` (never hand-edited)
- `apps/backend/prisma/schema.prisma` — update: inert `ToneGateDrill` model (no scoring fields)
- `apps/backend/prisma/migrations/20261214121000_add_tone_gate_drill/migration.sql` — **NEW**:
  hand-written additive migration (header + commented reversal)
- `apps/backend/prisma/seed.ts` + `apps/backend/prisma/sync-helpers.ts` — update: `toneGateDrillCfg`
  and the Step 5b hash-gated sync
- `apps/backend/src/modules/tone-gate/` — **NEW** module: `ToneGateRepository` → `ToneGateService` →
  `ToneGateNestController` (`GET /v1/tone-gate/drills`, public), wired in `app.module.ts`
- `packages/shared-constants/src/index.js` (+ `index.d.ts`) — update: `ROUTE_PATTERNS.toneGateDrills =
"/v1/tone-gate/drills"`
- `apps/backend/scripts/verify/verify-seed-counts.ts` — update: `EXPECTED_TABLE_COUNTS` 26→27
  (`ToneGateDrill: 20`), `EXPECTED_MANIFEST_ENTRIES["tone-gate-drills.json"] = 20`, live count query
- `apps/backend/scripts/__tests__/verify-seed-counts.test.ts` + `fixtures/verify-seed-counts.reduced.json`
  — update: 27-table expectation + reduced-`ToneGateDrill` negative test + fixture row
- `apps/backend/scripts/verify/verify-pipeline.ts` — update: manifest generator counts object-shaped
  envelope files (preserving the existing entries on regeneration)
- `apps/backend/scripts/__tests__/tone-gate-drills-seed.test.ts` — **NEW**: file-shape / no-scoring /
  minimal-pair / TonePair-6 / manifest guard
- `apps/backend/src/modules/tone-gate/**/__tests__/*.test.ts` — **NEW**: repository, service and
  controller (+ hermetic HTTP) tests
- `apps/backend/tests/integration/tone-gate-seed.test.ts` — **NEW**: DB idempotency proof (skipped
  without a seeded test DB + `RUN_DB_WRITE_TESTS=1`)
- `content/seed/phase2/tone-pairs.json` — **untouched** (the 6 sandhi rows stay)

### Item shape (as built)

| Field           | Column                                   | Purpose                                                                 |
| --------------- | ---------------------------------------- | ----------------------------------------------------------------------- |
| stable id       | `id`                                     | `gate-01`…`gate-20` (never reuses `pair-1`…`pair-6`)                    |
| pair text       | `chinese`                                | the two-syllable minimal pair (characters)                              |
| syllable 1      | `firstPinyin`                            | dictionary pinyin for the first syllable (tone-marked)                  |
| syllable 2      | `secondPinyin`                           | dictionary pinyin for the second syllable (tone-marked)                 |
| tone pattern    | `firstTone`, `secondTone`, `tonePattern` | tone number per syllable + `"1+2"` contrast                             |
| audio reference | `audioRef`                               | `audio/tone-gate/gate-01.mp3` … `gate-20.mp3`                           |
| —               | —                                        | **no** score, pass/fail or threshold field (scoring belongs to Epic 31) |

Each pair holds one segmental base twice with two different tones (e.g. `妈麻` mā/má = 1+2, `麻马`
má/mǎ = 2+3, `马骂` mǎ/mà = 3+4, plus 1+4 contrasts) so the drilled contrast is the tone pattern
itself. The 20 items cover six syllable bases (ma, ba, da, tang, hu, di) and all four tones.

**Owner sign-off (2026-12-14):** Epic 29 owns the dataset (`ToneGateDrill` +
`content/seed/phase2/tone-gate-drills.json`, inert, no scoring fields); content authorship accepted
as the 20 tone-contrast minimal pairs above.

### Invariants

- Exactly **20** items; the existing `TonePair` table stays at **6** rows.
- Idempotent seed: a second run inserts nothing (hash-gated `syncTable`; integration proof written).
- The manifest entry agrees with the seeded count (the repo's hash-gated delta sync is the pipeline).
- The gate surface reads the items through a declared path — `ROUTE_PATTERNS.toneGateDrills` =
  `/v1/tone-gate/drills`, added in the same commit as the endpoint.

## Architecture Integration

```
content/seed/phase2/tone-gate-drills.json (20 rows, gate-01…gate-20)
        ↓ syncTable(toneGateDrillCfg) — hash-gated seed
Postgres ToneGateDrill (inert, no scoring fields)
        ↓ ToneGateRepository.findAllDrills()
ToneGateService.getDrills()
        ↓
ToneGateNestController  →  GET /v1/tone-gate/drills (public)
        ↓ consumer
Gate scoring orchestrator (29.3) — scores the 20 drills
Gate wizard surface (29.6) — renders the 20 drills
```

The existing tone-pair chain is untouched: `content/seed/phase2/tone-pairs.json` (6 rows) →
`apps/backend/prisma/seed.ts` → Prisma `TonePair` → `FoundationsService.getPinyinTonesPool` →
`GET /v1/foundations/data/pinyin-tones` (route key `foundationsPinyinTones`,
`packages/shared-constants/src/index.js`).

## Technical Challenges & Solutions

**Problem:** Epic 29 depended on Epic 28 for tone-pair data, but Epic 28's completed scope never built a
20-item minimal-pair set and its BR records "No tone-gate code exists (Epic 29)". The only tone pairs
in the tree are 6 sandhi reference rows.
**Solution:** Epic 29 owns the dataset as Story 29.1, as a distinct dataset rather than an extension of
`TonePair`. Owner sign-off on ownership and content authorship recorded 2026-12-14.

**Problem:** running the mandated `db:checksum` regenerated `manifest.json` with `entries: 0` for
object-shaped phase 2 files (`grammar-patterns.json`, `character-tags.json`, `word-tags.json`,
`quiz-formats.json`), contradicting the existing manifest counts the seed-count gate asserts.
**Solution:** `runChecksumGeneration` now counts the primary item collection of object envelopes
(largest top-level array or summed nested bank arrays) instead of emitting 0, so regeneration preserves
the existing entries and adds `tone-gate-drills.json: 20`. Manifest regenerated, not hand-edited.

**Problem:** the repo has no dedicated test database in this environment and `.env.local` points at a
shared database; the seed-idempotency proof needs a writable seeded DB.
**Solution:** `tests/integration/tone-gate-seed.test.ts` is gated on reachable DB +
`RUN_DB_WRITE_TESTS=1` (same guard as `learner-track.test.ts`) and was skipped honestly; all file,
manifest, module and HTTP checks ran.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — added `toneGateDrills: "/v1/tone-gate/drills"`; controller route
      `@Controller("v1/tone-gate")` + `@Get("drills")` matches; existing route cited is
      `foundationsPinyinTones` = `/v1/foundations/data/pinyin-tones`
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (16 modules now,
      including `tone-gate`) and `apps/frontend/src/features/` (15 features) — new module
      `apps/backend/src/modules/tone-gate/` exists
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — seed JSON
      under `content/seed/phase2/` read into Postgres `ToneGateDrill`; read via Prisma by
      `ToneGateRepository.findAllDrills` behind `ToneGateService.getDrills`; the 6-row `TonePair` read
      via Prisma by `FoundationsService.getPinyinTonesPool`
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-14

## Testing Implementation

| Check                                                                                                                      | Result                                                                                                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run scripts/__tests__/tone-gate-drills-seed.test.ts` (+ `verify-seed-counts.test.ts`, `src/modules/tone-gate`) | 5 files, 25 tests passed, exit 0 (2026-12-14)                                                                                                                                            |
| Seed-file count guard = 20; no scoring fields (file-shape test)                                                            | pass — `tone-gate-drills-seed.test.ts` (20 items, exact key allowlist, forbidden-key regex, minimal-pair base + tone-mark checks)                                                        |
| `TonePair` stays 6 / `content/seed/phase2/tone-pairs.json` diff empty                                                      | pass — guard test pins 6 rows; `git diff -- content/seed/phase2/tone-pairs.json` empty                                                                                                   |
| Manifest agrees (`tone-gate-drills.json` entries 20 + sha256; existing entries preserved)                                  | pass — guard test checks real manifest entries/sha256; manifest regenerated with `npm run db:checksum --workspace=@mandarin/backend` (exit 0)                                            |
| Endpoint returns 20 drills (unit + hermetic HTTP)                                                                          | pass — repository/service/controller tests + `GET /v1/tone-gate/drills` hermetic supertest (200, 20 items)                                                                               |
| Idempotent sync: second run inserts 0; `TonePair` stays 6 (DB)                                                             | **skipped** — `tests/integration/tone-gate-seed.test.ts` written; no seeded test DB + `RUN_DB_WRITE_TESTS=1` in this environment                                                         |
| `npx prisma validate` / `npx prisma generate` (from `apps/backend`)                                                        | both exit 0 — schema valid; client regenerated v7.8.0                                                                                                                                    |
| `npm run typecheck --workspace=@mandarin/backend`                                                                          | exit 0                                                                                                                                                                                   |
| `npm run typecheck:prisma --workspace=@mandarin/backend`                                                                   | exit 2 — pre-existing unrelated failure `prisma/seed.ts(595,50)` (`loadJson<any>` → `CharacterTagsFile`); no new error in ToneGateDrill schema/code                                      |
| `npm run check:module-boundaries`                                                                                          | exit 0 — shared imports respect direction rule; naming guard clean                                                                                                                       |
| `npx vitest run src/nest/guards/__tests__/optional-auth-coverage.test.ts`                                                  | 11 tests passed, exit 0                                                                                                                                                                  |
| `npm test --workspace=@mandarin/shared-constants`                                                                          | 4 files, 25 tests passed, exit 0                                                                                                                                                         |
| `npm run format:check:changed`                                                                                             | exit 0 — every changed file is formatted                                                                                                                                                 |
| Fix pass `684b9b8a`                                                                                                        | drill-migration test (`tone-gate-drill-migration.test.ts`) + pipeline-counting test (`verify-pipeline.test.ts`) added; `verify-seed-counts` header; `/v1/tone-gate/drills` OpenAPI entry |

## Implementation Status

- **Status**: in-progress — implementation landed 2026-12-14; remaining: seeded-table count = 20
  (AC1) and seed idempotency (AC4) await a seeded test database (`RUN_DB_WRITE_TESTS=1`).
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: b08577f4 — `feat(story-29-1): add 20-item tone-gate minimal-pair dataset`; fixes
  `684b9b8a` — `fix(story-29-1): test drill migration and pipeline counting`

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR; Key Commit is backfilled
> from git history.
