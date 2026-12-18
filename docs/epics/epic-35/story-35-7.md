---
purpose: "Story 35-7 — PS-02 audio suppression, confusable interleaving (A28(2)), chunk-frame module constant and chunk-drill presentation note"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-7: Composer Candidates II — PS-02 Suppression, Confusable Interleaving, Chunk Frames

**Status:** completed

## Requirement

**As a** backend engineer, **I want** the mastery predicate, the A28(2) interleaving scope and the
formulaic chunk frames applied, **so that** mastered spoken items skip beginner audio, confusables
interleave, and chunks appear alongside new vocabulary.

Chunk frames are a typed module constant — no new table, no seed change (D6).

### Acceptance criteria

- [x] An `audio_spoken` row where `isMastered(row)` is true excludes the item from
      `kind: "audio_intro"` / beginner Pinyin drills only; production prompts remain eligible (AC10).
      _Verify: test on a mastered fixture profile._
- [x] Interleaving only within phonetic-cluster / homophone groups (`ROUTE_PATTERNS.phoneticClusters`,
      `charactersHomophones`); other items stay blocked; group size 1 unaffected; never crosses bands
      (A28(2)). _Verify: unit tests._
- [x] `modules/study/data/chunk-frames.ts` (~24 HSK 1–2 frames; validation test that every glyph/word
      exists in the seed and is HSK 1–2) emitted in the listening/speaking band as
      `kind: "chunk_frame"`, ≥ 1 when the band has ≥ 3 items and ~20 % of it (AC12). _Verify: data
      validation test + emitter test._
- [x] Chunk-drill presentation requirement and the 60–80 h research note recorded in the pack
      README; no API latency test (AC12). _Verify: docs note in
      `docs/epics/epic-35/README.md`._

### Rules

- The < 300 ms figure is a learner-retrieval presentation budget (frame rendered whole, no staged
  word-by-word build), not a server response time and not a gate.
- Empty `audio_intro` pool just shrinks the band; never 500. Interleaving never crosses bands.
- Formulaic chunks are not promoted to a seeded dataset/table in v1.

## Verification

| Command                                               | Result                                                                                                                                                                                                               |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`     | Pass — `tsc --noEmit`, 0 errors                                                                                                                                                                                      |
| `cd apps/backend && npx vitest run src/modules/study` | Pass — 14 files / 111 tests (chunk-frames seed validation, chunk-frame emitter, confusable interleaving, repository, provider, composer, candidate seam, allocator, property, HTTP route matrix, module DI, OpenAPI) |
| `npm test` (changed)                                  | Pass — backend 10 files / 73 tests; shared-constants 9 / 73; shared-utils 3 / 82; frontend no changed test files; shared-types no tests                                                                              |
| `npm run test:full --workspace=@mandarin/backend`     | Pass — 181 files / 1874 tests (optional-auth coverage inventory updated for the guarded `StudyQueueRepository` SRS read with the study guest short-circuit asserted)                                                 |
| `npm run lint`                                        | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                                                                                                  |
| `npm run build`                                       | Pass — all workspaces build (backend `tsc` + openapi copy, frontend `tsc -b && vite build`)                                                                                                                          |
| `npm run check:module-boundaries`                     | Pass — shared never imports features/modules; naming guard clean (confusable grouping read through the study-module repository)                                                                                      |
| `npm run format:check:changed`                        | Pass — every changed file formatted                                                                                                                                                                                  |
| `npm run validate:grammar-content`                    | N/A — no content file changed                                                                                                                                                                                        |

## Status

- Commits: `feat(story-35-7): add audio suppression interleaving and chunk frames` — PS-02 (AC10):
  the candidate provider imports the shared `isMastered` predicate and drops the `kind: "audio_intro"`
  beginner Pinyin drill for mastered `audio_spoken` items while always emitting the `word_production`
  prompt (the composer picks one candidate per item key, so mastered words are served as production
  and unmastered words as audio_intro; an empty audio_intro pool falls back to production and an
  empty listening pool only shrinks the band); A28(2): `StudyQueueRepository.findConfusableGrouping()`
  copies the phonetic-cluster member and character-homophone reading query patterns locally, the
  provider annotates reading/recognition candidates with a `phonetic:` / `homophone:` group key, and
  the composer interleaves only members of selected groups > 1 inside the reading block (blocked
  order preserved, group size 1 cleared, never across bands, group keys never emitted on other
  blocks); AC12: `data/chunk-frames.ts` holds 24 frozen HSK 1–2 formulaic frames validated against the
  phase-2 seed (every glyph + segmentable word exists and is HSK 1–2), and the listening/speaking
  band emits `kind: "chunk_frame"` items with the `chunkFrame` payload at
  `max(1, round(bandSize * 0.2))` (≥ 1 when band ≥ 3, 0 below 3, capped at band size/frame count)
  occupying band seats; tests cover the mastered fixture profile, non-mastered rows, non-audio
  dimensions, group interleave, blocked non-confusables, size-1 groups, no cross-band interleaving,
  the 20 % rule, the ≥ 3 threshold and the seed validation. The AC12 research note (60–80 h figure and
  the one-glance chunk-drill presentation budget — frame rendered whole, no staged word-by-word
  build, < 300 ms is not an API latency assertion) was verified in `docs/epics/epic-35/README.md`;
  no API latency test was added and no route/schema/OpenAPI change was made.
- Not done / limitations: chunk frames are module-local; no seeded dataset in v1.
