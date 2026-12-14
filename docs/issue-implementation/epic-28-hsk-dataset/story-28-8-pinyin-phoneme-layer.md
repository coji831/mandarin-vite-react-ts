---
purpose: "Implementation record for story 28.8 — add the nine missing pinyin phonemes to reach 21 initials + 38 finals = 59 with syllable parity measured"
status: completed
last-verified: 2026-12-14
type: story
---

# Implementation 28-8: Pinyin Phoneme Layer — 21 + 38 = 59 with Syllable Parity

> **BR Reference:** [`docs/business-requirements/epic-28-hsk-dataset/story-28-8-pinyin-phoneme-layer.md`](../../business-requirements/epic-28-hsk-dataset/story-28-8-pinyin-phoneme-layer.md)
> **Last Updated:** December 14, 2026
> **Status:** Completed
> **Key Commit:** `395db90b` — feat(story-28-8): add nine pinyin phonemes to reach 59

## Technical Scope

Pure addition to the `PinyinPhoneme` reference layer: nine missing rows are appended to
`content/seed/phase2/pinyin-phonemes.json` and the authoring source `content/pinyin/pinyin.json`,
taking the table from 50 rows (18 initials + 32 finals) to **59 rows (21 initials + 38 finals)**.
The existing 50 rows are untouched and no row is deleted; `io` never existed and remains absent.
`PinyinSyllable` is measured, not regenerated — the 2,045 rows are unchanged. No service,
controller, endpoint, payload shape, migration or DDL change; only comments and comments/test
updates accompany the data.

**Files:**

- `content/seed/phase2/pinyin-phonemes.json` — **update**: nine rows added (`init_c`, `init_s`,
  `init_z`, `fin_er`, `fin_van`, `fin_vn`, `fin_ueng`, `fin_ecirc`, `fin_apical_i`); grouped
  initials-then-finals, each sorted by id ascending.
- `content/pinyin/pinyin.json` — **update**: the same nine rows (byte-identical authoring source).
- `content/seed/manifest.json` — **update**: `pinyin-phonemes.json` entry →
  `{ "entries": 59, "sha256": "ee7a9c6c59f1b79933de90d06a5d00a61178d05f097dc4c41d49d89f6cbca88c" }`.
- `apps/backend/prisma/schema.prisma` — **comment only**: `PinyinPhoneme` header comment 59 rows /
  Initials 21 / Finals 38.
- `apps/backend/prisma/seed.ts` — **comment only**: step-4 comments 59 records / 21 init + 38 fin.
- `apps/backend/tests/integration/foundations-service.test.ts` — **update**: 21 initials / 38 finals
  and the nine new pinyin values present in the endpoint payload.
- `apps/backend/tests/integration/pinyin-phonemes-seed.test.ts` — **NEW**: file-only guard for the
  59 / 21 / 38 counts, `io` absence, nine additions, unique ids, AC field set and ordering.
- `docs/guides/data/seed-pipeline.md` — **update**: `PinyinPhoneme` count rows 50 → 59.

## Implementation Details

### The nine added rows

| id             | pinyin | phonemeType | type    | category                | ipa     | toneVariants                   |
| -------------- | ------ | ----------- | ------- | ----------------------- | ------- | ------------------------------ |
| `init_c`       | `c`    | initial     | initial | `affricate_aspirated`   | `/tsʰ/` | — (omitted on initials)        |
| `init_s`       | `s`    | initial     | initial | `fricative`             | `/s/`   | —                              |
| `init_z`       | `z`    | initial     | initial | `affricate_unaspirated` | `/ts/`  | —                              |
| `fin_er`       | `er`   | final       | simple  | `simple_final`          | `/ɚ/`   | `ēr, ér, ěr, èr, er`           |
| `fin_van`      | `üan`  | final       | nasal   | `nasal_final`           | `/yɛn/` | `yuān, yuán, yuǎn, yuàn, yuan` |
| `fin_vn`       | `ün`   | final       | nasal   | `nasal_final`           | `/yn/`  | `yūn, yún, yǔn, yùn, yun`      |
| `fin_ueng`     | `ueng` | final       | nasal   | `nasal_final`           | `/uəŋ/` | `wēng, wéng, wěng, wèng, weng` |
| `fin_ecirc`    | `ê`    | final       | simple  | `simple_final`          | `/ɛ/`   | `ê̄, ế, ể, ề, ê`                |
| `fin_apical_i` | `-i`   | final       | simple  | `simple_final`          | `/ɹ̩/`   | `zī, zí, zǐ, zì, zi`           |

Every added row carries the 12 AC keys (`id`, `pinyin`, `ipa`, `description`, `mouthPosition`,
`category`, `voiced`, `aspirated`, `type`, `pronunciationGuide`, `commonIssues`, `phonemeType`).
The six finals also carry `toneVariants` and write the consonant-only keys `mouthPosition`,
`voiced`, `aspirated` as `null`; initials omit `toneVariants` (Prisma `Json?` rejects plain `null`).

### Seed and DB counts

| phonemeType | before | after |
| ----------- | ------ | ----- |
| `initial`   | 18     | 21    |
| `final`     | 32     | 38    |
| **total**   | 50     | 59    |

```sql
SELECT "phonemeType", COUNT(*)::int AS "rows"
FROM "PinyinPhoneme" GROUP BY "phonemeType" ORDER BY "phonemeType";
-- after seed: final | 38 ; initial | 21

SELECT COUNT(*)::int AS "phonemes" FROM "PinyinPhoneme";
-- before: 50 ; after: 59

SELECT COUNT(*)::int AS "ioPhonemeRows" FROM "PinyinPhoneme" WHERE "pinyin" = 'io';
-- before and after: 0
```

Seed output (`npm run db:seed --workspace=@mandarin/backend`, exit 0):

```
🔡 Step 4/29: Syncing PinyinPhoneme...
  ✅ PinyinPhoneme: 9 inserted, 0 updated, 0 reconciled, 50 unchanged
  ✅ PinyinSyllable: 0 inserted, 0 updated, 0 reconciled, 2045 unchanged
```

The hash-gated delta sync wrote exactly the nine inserts; the 50 existing rows stayed unchanged.

### Syllable parity (Q4, Q5 — measured, not regenerated)

```sql
SELECT 'initial' AS "kind", p."pinyin", COUNT(s."id")::int AS "syllables"
FROM "PinyinPhoneme" p
LEFT JOIN "PinyinSyllable" s ON s."initial" = p."pinyin"
WHERE p."phonemeType" = 'initial' AND p."pinyin" IN ('c', 's', 'z')
GROUP BY p."pinyin"
UNION ALL
SELECT 'final', p."pinyin", COUNT(s."id")::int
FROM "PinyinPhoneme" p
LEFT JOIN "PinyinSyllable" s ON s."final" = p."pinyin"
WHERE p."phonemeType" = 'final' AND p."pinyin" IN ('er', 'üan', 'ün', 'ueng', 'ê', '-i')
GROUP BY p."pinyin"
ORDER BY 1, 2;
```

Result: initial `c` 85, `s` 85, `z` 85; final `er` 5, `üan` 5, `ün` 5, `ueng` 0, `ê` 0, `-i` 0.
Q5 `SELECT COUNT(*)::int AS "syllables" FROM "PinyinSyllable"` → **2,045** before and after.
`git diff --exit-code -- content/seed/phase2/pinyin-syllables.json` → exit 0 (empty). No syllable
row rebuilt; the 5 `io` syllable rows remain untouched.

### Manifest

`content/seed/manifest.json` → `phase2["pinyin-phonemes.json"]`:

```json
{
  "entries": 59,
  "sha256": "ee7a9c6c59f1b79933de90d06a5d00a61178d05f097dc4c41d49d89f6cbca88c"
}
```

The sha256 is the lowercase hex hash of the exact edited file bytes, matching
`apps/backend/scripts/verify/verify-pipeline.ts:86-89`. All other manifest entries are untouched
(`character-tags.json` 100, `word-tags.json` 200, `pinyin-syllables.json` 2045).
`npm run db:checksum` was not run (its generator zeroes object-rooted entries — pre-existing defect).

## Architecture Integration

```
content/seed/phase2/pinyin-phonemes.json (59 rows)
        ↓ syncTable(pinyinPhonemeCfg, hash-gated delta)
Postgres PinyinPhoneme (21 initials + 38 finals)
        ↓ prisma.pinyinPhoneme.findMany()
FoundationsService.getPinyinTonesPool
        ↓ GET /v1/foundations/data/pinyin-tones  (route key foundationsPinyinTones)
Pinyin + Tones tabs (initials length 21, finals length 38, combinations 409)
```

Route key `foundationsPinyinTones` = `/v1/foundations/data/pinyin-tones`
(`packages/shared-constants/src/index.js:33`). No consumer assumes 50; payload shape unchanged.
`FoundationsService.getPinyinTonesPool` (`apps/backend/src/modules/foundations/services/FoundationsService.ts:51-114`)
filters `phonemeType === "initial" | "final"` and maps rows automatically. Only the hard-coded
counts lived in the integration test.

## Technical Challenges & Solutions

The spec's phrase "for finals the consonant-only keys are written as `null`… existing finals omit
them" was resolved by the AC: every new row carries the full 12-key field set, so the six finals
explicitly include `mouthPosition: null`, `voiced: null`, `aspirated: null`, `ipa`, `description`
and `commonIssues`; initials omit `toneVariants` entirely, as the existing initials do.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no new endpoint: route key `foundationsPinyinTones` = `/v1/foundations/data/pinyin-tones` from `packages/shared-constants/src/index.js:33`
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/` — `FoundationsService.getPinyinTonesPool` in `apps/backend/src/modules/foundations/services/FoundationsService.ts:51-114`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres `PinyinPhoneme` read via Prisma; seed reads `content/seed/phase2/pinyin-phonemes.json`; authoring source `content/pinyin/pinyin.json` updated
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR; Key Commit is backfilled from git history.

## Testing Implementation

| Check                                                                                                                                               | Result                                                   |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `npx prisma validate` (from `apps/backend`)                                                                                                         | schema valid, exit 0                                     |
| `npx vitest run --config vitest.integration.config.ts tests/integration/foundations-service.test.ts tests/integration/pinyin-phonemes-seed.test.ts` | 2 files, 11 tests passed, exit 0                         |
| `npm run db:verify:pipeline:phase3 --workspace=@mandarin/backend`                                                                                   | PASS 16/16, 0 failed, exit 0                             |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                   | exit 0                                                   |
| `npm run lint --workspace=@mandarin/backend`                                                                                                        | exit 0                                                   |
| `npm run db:seed --workspace=@mandarin/backend`                                                                                                     | exit 0 — 9 inserted, 0 updated, 50 unchanged             |
| Q1 / Q2 / Q3                                                                                                                                        | final 38 · initial 21 / io 0 / total 59                  |
| Q4 / Q5                                                                                                                                             | c/s/z 85 each; er/üan/ün 5, ueng/ê/-i 0; syllables 2,045 |
| `git diff --exit-code -- content/seed/phase2/pinyin-syllables.json`                                                                                 | exit 0 (empty)                                           |
| `FoundationsService.getPinyinTonesPool()`                                                                                                           | initials 21, finals 38, combinations 409, nine present   |
