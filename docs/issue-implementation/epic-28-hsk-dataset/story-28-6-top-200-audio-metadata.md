---
purpose: "Implementation record for story 28.6 — the Top 200 audio reference settled as a route-level resolved reference (200/200 resolved, 0 failures), with no audioAssetUri column and the two-speed assets deferred to Epic 38"
status: completed
last-verified: 2026-12-14
type: story
---

# Implementation 28-6: Audio Metadata for the Top 200

> **BR Reference:** [`docs/business-requirements/epic-28-hsk-dataset/story-28-6-top-200-audio-metadata.md`](../../business-requirements/epic-28-hsk-dataset/story-28-6-top-200-audio-metadata.md)
> **Last Updated:** December 14, 2026
> **Status:** Completed
> **Key Commit:** `c3a1f727` — docs(story-28-6): record Top 200 resolved TTS audio reference

## Technical Scope

Artifact-only record — no code, content or schema change. Per D4 the Top 200's audio is a **resolved
reference** through the existing TTS capability, asserted over all 200 `casualSpokenRank` words rather
than stored in a new column. No live HTTP calls or synthesis were made. This doc is the committed record;
raw outputs and the 200 resolved rows live in the gitignored
`verification-artifacts/epic-28-hsk-dataset.md` §28.6.

**Files:** none — artifact-only; this implementation doc is the committed record.

## Implementation Details

### Mechanism (verified against existing code)

Mechanism name: **route-level resolved-reference assertion (artifact-only)**.

- **Route:** `ROUTE_PATTERNS.ttsAudio = "/v1/tts"` (`packages/shared-constants/src/index.js:9`), handled
  by `AudioNestController.getTtsAudio`
  (`apps/backend/src/modules/audio/nest/audio-nest.controller.ts`): `@Controller("v1/tts")`, `@Post()`,
  `@HttpCode(200)`, `@UseGuards(OptionalAuthGuard)`; body `{ text?, voice? }`, with `voice` defaulting to
  `audioConfig.voiceDefault = "cmn-CN-Wavenet-B"` (`apps/backend/src/modules/audio/config.ts`).
- **Input gate:** `AudioService.getTtsUrl(text, voice)`
  (`apps/backend/src/modules/audio/services/AudioService.ts`) rejects empty/blank text, rejects more than
  `audioConfig.maxWords` (**15**) whitespace-separated words, and rejects text where `isHanziText(text)` is
  false. `isHanziText` is `/[\u3400-\u9FFF]/.test(text ?? "")`
  (`packages/shared-utils/src/pinyin/pinyinNormalization.ts:164`) — it checks for _at least one_ Hanzi
  glyph, not that every character is Hanzi.
- **Resolution:** `computeTTSHash(text, voice)` = SHA-256 of `` `${text}-${voice}` ``
  (`apps/backend/src/modules/audio/services/paths.ts`) → `defaultWordPath` → `tts/{hash}.mp3` →
  `AudioSynthesizer.synthesizeToPath` (GCS exists → re-sign; miss → synthesize → upload → sign). There is
  no per-word asset store and no `audioAssetUri` field.

### Q1 — the 200 ranked words

```sql
SELECT "id", "simplified", "casualSpokenRank"
FROM "Word"
WHERE "casualSpokenRank" IS NOT NULL
ORDER BY "casualSpokenRank" ASC;
```

Result: **200 rows**. Each row's `simplified` was passed through the real `AudioService.getTtsUrl` with
in-memory stubs for GCS / TTS / Redis (no live HTTP, no synthesis, no billable calls):

```text
trimmedNonEmpty      = 200
isHanziTextTrue      = 200
regexHanziTrue       = 200   (^[\u4e00-\u9fff]+$)
tokensWithin1to15    = 200
maxGlyphs            = 3
maxStringLength      = 3
maxTokens            = 1     (all 200 are single whitespace tokens)
```

**Resolution: 200/200 resolved, 0 failures** (`unresolvedWords = []`).

Sample (rank 1): `w_00001` `爱` → hash
`536a0a09622578c453594ec1736d9bd1b03ed65631fee3f2c0ffcf560f2240b5` → path
`tts/536a0a09622578c453594ec1736d9bd1b03ed65631fee3f2c0ffcf560f2240b5.mp3`.

### Resolved-reference schema (one per ranked word)

```json
{
  "wordId": "w_00001",
  "casualSpokenRank": 1,
  "text": "爱",
  "method": "POST",
  "route": "/v1/tts",
  "voice": "cmn-CN-Wavenet-B"
}
```

All 200 rows are recorded in artifact §28.6 with the route copied from `ROUTE_PATTERNS.ttsAudio` and the
default voice from `audioConfig.voiceDefault`.

### Withdrawal spelling

```bash
rg -n "audioAssetUri|audio_asset_uri" apps content packages
```

Result: **0 matches** (`rg` exit 1). `audio_asset_uri` is recorded as **withdrawn, not renamed**;
`docs/` is excluded because it carries the withdrawal record. No schema column, seed key or code
reference exists.

`git diff --exit-code -- apps/backend/prisma/schema.prisma` → exit 0 (empty).

### Decision, deferral and open question

- **D4 (owner, 2026-12-14):** the Top 200's audio reference is a **resolved reference through the existing
  TTS capability; no column is added** (BR README D4).
- **Deferred:** pre-generated two-speed (native-speed + learner-speed) audio assets → **Epic 38 — Fast
  Casual Loop (recorded 2026-12-14)**.
- **Open question for the architect:** whether a live-synthesis probe (real signed URLs for all 200 words)
  is wanted — likely Epic 38's pre-gen work. This story builds no live loop or pipeline.
- **Verdict:** report-only. A word that fails the gate is listed as `unresolvedWords`; the promotion story
  for a runtime/gate check is **Epic 38 — Fast Casual Loop**. Today `unresolvedWords` is empty
  (200/200 resolved).

## Architecture Integration

The record reads the ranked `Word` rows fixed by 28.5 (`Word.casualSpokenRank` non-null, 1..200) and points
at the existing TTS capability (`modules/audio`: `AudioNestController` → `AudioService` →
`AudioSynthesizer` → `AudioPathCache` / `AudioUrlSigner`). It introduces no table, column, endpoint or
asset pipeline. Story 28.10 asserts the 200; Epic 38 receives the two-speed pre-generation work.

```
Word (200 rows, casualSpokenRank 1..200) → POST /v1/tts { text: simplified, voice: cmn-CN-Wavenet-B }
        ↓ existing capability                          ↓
AudioService.getTtsUrl validation → computeTTSHash → tts/{hash}.mp3 → synthesize-or-resign
        ↓ deferred to
Epic 38 — pre-generated two-speed audio assets
```

## Technical Challenges & Solutions

```
Problem: isHanziText only asserts at least one Hanzi glyph (/[\u3400-\u9FFF]/), not that the whole string
is Hanzi.
Solution: recorded that semantics as measured and separately asserted all 200 simplified strings match
^[\u4e00-\u9fff]+$ (200/200) alongside the gate's own checks.
```

```
Problem: a live 200-call TTS loop would synthesize/upload up to 200 billable GCS/TTS assets and require
live Google credentials.
Solution: exercised the real AudioService validation, hash and path resolution with in-memory stubs for
GCS/TTS/Redis (no network, no synthesis); recorded the live-synthesis probe as an open question for the
architect (likely Epic 38).
```

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — `ttsAudio = "/v1/tts"` at `:9`; `AudioNestController` `@Controller("v1/tts")` + `@Post()`
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/` — `modules/audio` verified (`AudioNestController`, `AudioService`, `AudioSynthesizer`, `config.ts`, `paths.ts`)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres `Word.simplified` + `casualSpokenRank` via `POST /v1/tts`
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

| Check                                                                                      | Result                                                   |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| Q1 against seeded Postgres                                                                 | 200 ranked rows                                          |
| Input gate per word (`trimmedNonEmpty`, `isHanziText`, `^[\u4e00-\u9fff]+$`, 1..15 tokens) | 200 / 200 / 200 / 200                                    |
| Max glyphs · max tokens                                                                    | 3 glyphs · 1 token                                       |
| Resolution through `AudioService.getTtsUrl` (in-memory stubs, default voice)               | **200/200 resolved, 0 failures**, `unresolvedWords = []` |
| `rg -n "audioAssetUri\|audio_asset_uri" apps content packages`                             | 0 matches (exit 1)                                       |
| `git diff --exit-code -- apps/backend/prisma/schema.prisma`                                | exit 0 (empty)                                           |
