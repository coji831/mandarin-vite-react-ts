---
purpose: "Epic 35 pack — Standard HSK Loop: goal, scope, seam contracts, story table with the 50% pause point, acceptance criteria, decisions, deferrals, edge cases, design note, verification-at-close record"
status: completed
last-verified: 2026-12-18
type: planning
---

# Epic 35: Standard HSK Loop

**Status:** completed — closed 2026-12-18 on 35-1–35-16 (evidence:
[verification-artifact-35-16.md](verification-artifact-35-16.md)); the 50 % pause point sat after
story 35-8 (story index 8 of 16)

**Binding text:** [`docs/planning/epics/epic-35.md`](../../planning/epics/epic-35.md) (wins on conflict;
the measured premise corrections below are adopted over it). Carries MVP-05 and MVP-06; implements BM-4
for the Standard track. Consumers: epics 36, 37, 38, 39, 40, 41, 42, 43, 44, 47, 49 (via the mastery,
`LoopPreview` and `StudyQueue` seams); release gate: epic 48. Depends on 27, 28, 29, 30 and 31 (all
`completed`). **UI: dashboard daily-plan strip (existing overview archetype) + the two existing session
routes + the goal-router preview step; no new page archetype** — design note below.

**Measured tree state at planning (2026-12-18):** 21 backend modules under
`apps/backend/src/modules/`; 18 frontend features under `apps/frontend/src/features/`;
`ROUTE_PATTERNS` has 66 key entries / 65 distinct names (duplicate `radicalsCharacters` at
`index.js:37`/`:69`, untouched) and no `studyQueue` or `goalRouterPreview` key; OpenAPI has 64 paths;
`SRS_ITEM_TYPES` has 5 members (`pinyin-syllable`, `tone-syllable`, `radical`, `character-radical`,
`word`); `content/seed/phase2/grammar-patterns.json` has 21 rows (L1 8 · L2 8 · L3 2 · L4 3); HSK 1–2
word rows are 497 + 747 = 1,244; `RequireToneGateGuard` is shipped but mounted on no production route
today; `packages/shared-types` has no test runner (`"test": "echo \"No tests yet\""`).

**Premise corrections adopted (measured, authoritative over the binding text):**

| #   | Premise in epic text                               | Measured truth (adopted)                                                                                                                                                                                                                                                                                                          |
| --- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | `stability` / session / production counters exist  | **Absent everywhere.** `SrsCardState` has only `studyCount`, `correctCount`, `lapses`, `intervalDays`, `state`, `source`. 35 adds additive columns (D1/D2).                                                                                                                                                                       |
| P2  | `is_hsk_handwriting_subset`                        | Real symbol is **`Character.isHskHandwritingSubset`** (`schema.prisma:265`); source key `isHskHandwritingSubset` in `character-tags.json` (100 ids), seeded via `applyStudyTags`. No snake_case field exists.                                                                                                                     |
| P3  | `ReviewService.ts:297` (`char` prefix)             | Current line is **`ReviewService.ts:304`** (`includeCharacterRadical = !typePrefix \|\| typePrefix === "char"`); type normalization is `:285`.                                                                                                                                                                                    |
| P4  | FE/BE item-type fracture                           | FE `ReviewPicker.tsx:41` sends **`char-radical`**; BE matches only prefix **`char`** → all four include-flags false → empty queue. `SRS_ITEM_TYPES` has **5** (`word` included); `getReviewItems` prefetches only 4 (not `word`) with a **dimension-unaware** key `${itemType}:${itemId}` (`:295`) and has **no `word` builder**. |
| P5  | "dashboard daily-plan strip"                       | **Does not exist.** `DashboardPage` renders `DashboardWelcome` / `DashboardSections` / `DashboardGuest` + `ToneDemoCard`; only real data is `usePhaseGate()`.                                                                                                                                                                     |
| P6  | `/v1/study/queue`                                  | **No `/v1/study/*` route, key or module.** `ROUTE_PATTERNS` spans `index.js:7–75` (66 entries, 65 distinct — duplicate `radicalsCharacters` at `:37`/`:69`, untouched). No `goalRouterPreview` key. OpenAPI has 64 paths; `goal-router-openapi.test.ts` asserts `/v1/goal-router/preview` is **undefined**.                       |
| P7  | `isMastered` / `getStudiedSet` / `LoopPreview`     | **None exist in code.** `LoopPreview` exists only as an FE hook-local type (`useLoopPreviews.ts:11–17`, returns both `null`, no network call).                                                                                                                                                                                    |
| P8  | `failedItemType` / `failedItemId` / `quiz_failure` | **Absent** from schema/code; `quiz_failure` only in the `ReviewLog.source` schema comment (`schema.prisma:632`); `recordRating` sources are `{due,recent,all,viewed}` (`:415-420`). `ReviewLog` has **no writer**.                                                                                                                |
| P9  | Q8 comprehension                                   | `ComprehensionQuizStrategy` is **multiple-choice only** (`ComprehensionQuestion` `:21–29`, config `:262–266`, generate `:270–333`). No FE comprehension type/view.                                                                                                                                                                |
| P10 | AC9 copy premise                                   | Copy string **absent** from FE; no "Switch to Immersion" control exists (absence claim holds).                                                                                                                                                                                                                                    |
| P11 | Grammar 70/148                                     | 21 rows (L1 8 · L2 8 · L3 2 · L4 3); validator `scripts/validate-grammar-content.ts` has min 21, **no cap**. HSK 1–2 word rows: 497 + 747 = **1,244**.                                                                                                                                                                            |
| P12 | Other line refs                                    | `PhaseGate` model at schema **296–330** (`track` :302, goal columns :305–309); phonetic-cluster keys at `index.js:62,64,65`; `ReviewView` still renders `ReviewPicker` at `:106` (`case "pick"`) even though `ReviewPage` already hosts the picker on its own overview route.                                                     |
| P13 | `RequireToneGateGuard`                             | Shipped, but **mounted on no production route** today.                                                                                                                                                                                                                                                                            |
| P14 | shared-types tests                                 | `packages/shared-types` has **no test runner**; contract tests for shared-constants live in `packages/shared-constants/src/__tests__/*.test.js`; backend/frontend carry the rest.                                                                                                                                                 |

## Goal

Make `track = standard_hsk` compose the existing review and quiz lanes differently: a weighted four-skill
queue over the three bands (40–50 % listening and speaking, 40–45 % reading and recognition, 10–15 %
writing) with the 80/20 recognition-vs-writing split, the mastery and `LoopPreview` seam contracts, the
quiz-failure → review wiring repair, typed Q8 comprehension, the ≥ 148 HSK 1–2 grammar target, and the
dashboard daily-plan strip — adding no new page.

## Scope

**In:**

- **Seam contracts (35-1):** `isMastered` / `getStudiedSet` / `MASTERY_THRESHOLDS` in
  `packages/shared-constants` (locked `audio_spoken` predicate: stability ≥ 21 days, ≥ 3 successful
  productions, ≥ 2 sessions); `STUDY_BAND_BOUNDS` / `STUDY_SKILL_MODES`; `LoopPreview*` /
  `StudyQueue*` types in `packages/shared-types`; `ROUTE_PATTERNS.studyQueue` /
  `ROUTE_PATTERNS.goalRouterPreview`; `REVIEW_ITEM_TYPE_ALIASES` + `normalizeReviewItemType`.
- **Mastery backing (35-2):** additive `SrsCardState` columns (`stabilityDays`,
  `productionSuccessCount`, `productionSessionCount`, `lastProductionAt`) and the `audio_spoken`
  write-path accounting in `ReviewService.recordRating`.
- **Review wiring repair (35-3, 35-4):** item-type unification onto `SRS_ITEM_TYPES` with exact
  matching, the dimension-aware SRS key, a `word` builder, the FE picker's canonical values;
  `QuizAttemptAnswer.failedItemType` / `failedItemId` + `quiz_failure` rating source.
- **Study queue (35-5, 35-6, 35-7):** `GET /v1/study/queue` behind
  `@UseGuards(OptionalAuthGuard, RequireToneGateGuard)`, the band allocator / anti-passive-grind
  rebalancer, recognition reachability, writing-subset filter, grammar level order, PS-02 audio
  suppression, confusable interleaving (A28(2)), formulaic chunk frames.
- **Dashboard strip (35-8):** `useDailyPlan` + `DailyPlanStrip` in `DashboardSections` (overview
  archetype).
- **Grammar authoring (35-9, 35-10):** ≥ 148 HSK 1–2 patterns (D10) + validator count rule + level
  query via `GET /v1/grammar/patterns?hskLevel=1|2`.
- **Q8 comprehension (35-11, 35-12):** ≥ 1 typed comprehension question graded server-side, P3→4 gate
  reachability; FE `ComprehensionQuestionView`; A28(1) `ReviewPicker` split out of `ReviewView`.
- **LoopPreview (35-13, 35-14):** public read-only `GET /v1/goal-router/preview` +
  `standard_hsk` provider (deterministic, `fastCasual: null`) + preview step consuming real providers.
- **AC9 (35-15):** `WRITING_SUBSET_COPY` on Standard HSK review surfaces; assertion that no unbadged
  immersion control exists.
- **Close (35-16):** verification artifact, Tier 1 + Tier 2, AC ticks.

**Out (and receivers):**

- Writing canvas / handwriting SRS dimension in the queue -> **epic 36**.
- Speaking timer, prompts and the weekly speaking target rail on the dashboard -> **epic 37**.
- Real `fast_casual` `LoopPreviewProvider` adapter + both-real integration test -> **epic 38**.
- Pinyin removed from default textbook dialogues -> **epic 39**.
- FSRS-weighted ordering and true stability scheduling -> **epic 45**.
- Mock exams -> **epic 46**; any change to the 9 existing quiz formats -> not this epic.
- Grammar shortfall (< 148) -> **EXP-01** (measured record in this README).
- Grammar-pattern SRS rating / `grammar_usage` SRS item type -> not v1 (`SRS_ITEM_TYPES` stays
  closed at 5).
- S-04 "Home & Daily Queue" page / S-08 queue homes -> not v1 (dashboard rail is the surface).

## Decisions

- **D1 — Mastery seam contract (`packages/shared-constants`, `src/mastery.js`).**
  `MASTERY_THRESHOLDS = Object.freeze({ audio_spoken: Object.freeze({ minStabilityDays: 21,
minSuccessfulProductions: 3, minSessions: 2 }) })`; `isMastered(evidence)` returns true only for
  `skillDimension === "audio_spoken"` with `stabilityDays >= 21`, `productionSuccessCount >= 3`,
  `productionSessionCount >= 2`; `getStudiedSet(rows, { skillDimension?, masteredOnly? })` returns
  `ReadonlySet<string>` of `${itemType}:${itemId}` over rows with `studyCount > 0`. Pure,
  DB-agnostic; field names equal the Prisma columns.
- **D2 — Mastery backing.** Additive `SrsCardState` columns via migration
  `20261219090000_add_srs_mastery_columns`: `stabilityDays Float @default(0)`,
  `productionSuccessCount Int @default(0)`, `productionSessionCount Int @default(0)`,
  `lastProductionAt DateTime?`. Producer = `ReviewService.recordRating` when
  `skillDimension === "audio_spoken"`: `good`/`easy` increment `productionSuccessCount`, set
  `stabilityDays = max(stabilityDays, intervalDays)`, increment `productionSessionCount` on a new UTC
  day (`lastProductionAt = now`); `again` resets `stabilityDays = 0` (counters stay cumulative).
  Other dimensions and `null` untouched.
- **D3 — `LoopPreview` contract + endpoint.** `LoopPreview { track, title, summary, composition,
sampleItems }`, `LoopPreviewResponse { standardHsk, fastCasual }`,
  `LoopPreviewProvider`/`LoopPreviewProviderMap`; backend provider registry in
  `modules/goal-router/providers/`: `{ standardHsk: StandardHskLoopPreviewProvider, fastCasual: null }`.
  `GET /v1/goal-router/preview` is **public, read-only** (guest wizard works); the `standard_hsk`
  provider is deterministic (4–6 samples across the three bands, one chunk frame, one writing-subset
  character); a null slot renders an honest `Empty`, never a fabricated sample.
- **D4 — Study-queue route & module.** `GET /v1/study/queue?limit=` (default 20, range 10–50, else
  400 `VALIDATION_ERROR`); new backend module `apps/backend/src/modules/study/`;
  `ROUTE_PATTERNS.studyQueue = "/v1/study/queue"`; guards
  `@UseGuards(OptionalAuthGuard, RequireToneGateGuard)`; OpenAPI path + parity test. JSON field names
  are camelCase; closed enum values stay snake_case. No new error constants — reuse
  `TONE_GATE_REQUIRED`, `VALIDATION_ERROR`, `LOAD_FAILED` 500 envelope.
- **D5 — Queue composition.** Bands from `STUDY_BAND_BOUNDS` (0.40–0.50 / 0.40–0.45 / 0.10–0.15);
  allocation anchors at midpoints **45 % / 42.5 % / 12.5 %** with largest-remainder integer rounding;
  a short band takes what exists, spills the remainder in band order (`listening_speaking →
reading_recognition → writing`) and sets `degraded: true`. Anti-passive-grind (AC5): allocation is
  the rebalancer. `fast_casual` → `activeTrack: "fast_casual"`, empty `bands`/`blocks`, `degraded:
false`; `track: null` or guest with a valid gate token → `activeTrack: null`, empty. One
  `switch (track)` — the composer is closed over the two tracks.
- **D6 — Candidate selection.** Reading/recognition: HSK 1–2 words via `digital_recognition`,
  ordering hints order only, never exclude (AC3). Grammar enters the reading band only when
  `PhaseGate.phase1Passed === true`, ordered `(hskLevel, sortOrder)`, capped at 1/3 of the band (AC4).
  Writing strictly `Character.isHskHandwritingSubset = true` in the query (AC2). PS-02: an
  `audio_spoken` row where `isMastered(row)` excludes the item from `kind: "audio_intro"` / beginner
  Pinyin drills only. Interleaving only within phonetic-cluster / homophone groups (A28(2)), never
  across bands. Formulaic chunk frames in `modules/study/data/chunk-frames.ts` (~24 HSK 1–2 frames,
  validation test), emitted in the listening/speaking band as `kind: "chunk_frame"` (≥ 1 when the
  band has ≥ 3 items, ~20 % of it).
- **D7 — Review item-type unification.** Canonical set = `SRS_ITEM_TYPES`. New shared helper
  `REVIEW_ITEM_TYPE_ALIASES` + `normalizeReviewItemType(value)` in `srs.js`
  (`pinyin→pinyin-syllable`, `tone/tones→tone-syllable`, `radical/radicals→radical`,
  `char/char-radical/character/character-radical→character-radical`; unknown → `null`). Backend
  matches exact normalized types (the `typePrefix === "char"` branch at `ReviewService.ts:304` is
  removed); `getDueCount` uses the same mapper; prefetch key becomes dimension-aware
  `${itemType}:${itemId}:${skillDimension ?? ""}` via one `srsKey()` helper; `findByUserAndTypes`
  adds `"word"` + new `buildWordItem` (`itemType: "word"`, default `skillDimension:
digital_recognition`); FE `ReviewPicker` sends canonical values, FE `ReviewItemType` gains `"word"`,
  `reviewStrategyRegistry` gains a `word` alias reusing the pinyin step.
- **D8 — Quiz-failure → review.** Additive migration `20261219091000_add_quiz_answer_failed_item`:
  `QuizAttemptAnswer.failedItemType String?`, `failedItemId String?`. `QuizService.submitAnswer`
  accepts optional `failedItemType`/`failedItemId`, validates against `SRS_ITEM_TYPES` (invalid → 400
  `VALIDATION_ERROR`), persists them. When `correct === false` and both present: after the answer
  write, `ReviewService.recordRating(userId, { itemType, itemId, rating: "again", source:
"quiz_failure" })`. Legacy payloads behave unchanged; correct answers create no review item.
  `ReviewLog` stays unwritten.
- **D9 — Q8 comprehension.** `ComprehensionQuestion` gains `answerMode?: "choice" | "typed"` (default
  `"choice"`) and `acceptedAnswers?: string[]`; generator still emits
  `COMPREHENSION_QUIZ_QUESTION_COUNT = 5` with ≥ 1 typed (last slot). Persistence reuses existing
  columns (`pinyinInput` / `correctPinyin`, tones 0, `category = "comprehension"`, `correct` computed
  server-side: NFKC + trim + collapse spaces, exact match). Pass threshold unchanged (0.6). FE adds
  `ComprehensionQuestionView` registered under `comprehension` in `QUESTION_VIEWS` + phase-3
  `PHASE_CONFIGS`. A28(1): remove `ReviewPicker` from `ReviewView` (`case "pick"` branch deleted).
- **D10 — Grammar authoring.** Target = **≥ 148 HSK 1–2 patterns total** → author **132 new rows** on
  top of the existing 16 L1–2 rows (L1 60 / L2 88 guideline). Same file/shape
  (`content/seed/phase2/grammar-patterns.json`), ids continue `gr_0022`… sequential, `gr_XXXX_exN`
  examples (≥ 3 each), `phase` 2, `metadata.family` + `metadata.hskSource` non-empty, every segment
  `entityId` resolves in `characters.json`/`words.json`. Validator adds the count rule (HSK 1–2 ≥
  148). Fallback: record the measured shortfall and defer to **EXP-01**.
  **Sequencing note (35-9, owner-approved):** the validator ≥ 148 count rule lands in **35-10**
  together with the HSK 2 batch so the live file never fails the min-21 validator mid-epic; 35-9
  authors the 52-row HSK 1 batch only (L1 60, file 73) and updates the pinned seed-count gate to
  68 HSK 1–2 patterns / 73 manifest entries.
- **D11 — AC9 copy + no unbadged immersion control.** `WRITING_SUBSET_COPY = "Official HSK 1–2
Writing Subset: 100 chars (80% of study focuses on recognition)"` in
  `apps/frontend/src/features/review/constants/` (single source); rendered on the review entry page
  and in `ReviewComplete` only when `phaseGate.track === "standard_hsk"`. Assertion test: no control
  matching `/immersion/i` exists (or any present one is badged "Mid-Size Roadmap").
- **D12 — Seam contract tests.** `packages/shared-constants/src/__tests__/mastery.test.js`
  (boundaries 20.99/21, 2/3 productions, 1/2 sessions, non-`audio_spoken` and `null` → false,
  `Object.isFrozen`, barrel re-export identity); `study-bands.test.js`; `route-patterns.test.js` pins
  the two new keys. Backend `modules/review/__tests__/mastery-seam.test.ts`. LoopPreview contract
  pinned by the goal-router OpenAPI parity test.
- **D13 — Migration strategy.** Hand-written additive SQL only (`ALTER TABLE … ADD COLUMN IF NOT
EXISTS …`), filenames after `20261218010000`; defaults keep existing rows valid; apply via
  `prisma migrate deploy`; **never `prisma migrate reset`**. `ReviewItem` legacy model and the
  `SrsCardState` unique index untouched.
- **D14 — Dashboard strip.** FE `features/dashboard` service `studyQueueService.ts` + hook
  `useDailyPlan.ts` → `GET ROUTE_PATTERNS.studyQueue`; `DailyPlanStrip` rendered in
  `DashboardSections` only (authenticated Phase 2+, overview archetype); hidden for `fast_casual`,
  hidden for guests, `activeTrack: null` → honest Empty with goal-router CTA, 403
  `TONE_GATE_REQUIRED` → gated state linking to `learn_tone_gate`. Strip actions are secondary/ghost.
- **D15 — Ownership.** `modules/study` (new) owns the queue route/composer; `modules/review` owns type
  unification, mastery write accounting and the `quiz_failure` source; `modules/quiz` owns
  `failedItemType` capture, comprehension typed question and grading; `modules/goal-router` owns the
  preview endpoint + provider registry; `packages/shared-constants` owns `mastery.js` + `study.js` +
  alias map; `packages/shared-types` owns `LoopPreview*` + `StudyQueue*` + additive quiz fields; FE
  `features/dashboard` owns the strip, `features/review` the picker/copy, `features/quiz` the
  comprehension view, `features/goal-router` the preview step + hook; `content/seed/phase2/
grammar-patterns.json` + `scripts/validate-grammar-content.ts` own grammar authoring.
- **D16 — Story count & pause point.** 16 stories; **pause after 35-8 (8/16)**. First half =
  contracts, mastery schema, review wiring repair (two stories), study-queue composer + guard + rules
  (three stories), dashboard strip. Second half = grammar authoring (two stories), Q8 comprehension
  BE + FE/A28 split (two stories), LoopPreview endpoint + preview step (two stories), AC9 copy,
  verification/close.

## Seam contracts

### `packages/shared-constants` (35-1) — `src/mastery.js`, `src/study.js`, `src/srs.js` + `index.js` barrel + `index.d.ts`

```ts
// mastery (locked audio_spoken predicate)
export const MASTERY_THRESHOLDS: {
  readonly audio_spoken: {
    readonly minStabilityDays: 21;
    readonly minSuccessfulProductions: 3;
    readonly minSessions: 2;
  };
};
export interface MasteryEvidence {
  skillDimension?: string | null;
  stabilityDays?: number | null;
  productionSuccessCount?: number;
  productionSessionCount?: number;
}
export function isMastered(evidence: MasteryEvidence | null | undefined): boolean;
export interface StudiedRow {
  itemType: string;
  itemId: string;
  skillDimension?: string | null;
  studyCount: number;
  stabilityDays?: number | null;
  productionSuccessCount?: number;
  productionSessionCount?: number;
}
export function getStudiedSet(
  rows: readonly StudiedRow[],
  query?: { skillDimension?: string; masteredOnly?: boolean },
): ReadonlySet<string>; // keys `${itemType}:${itemId}`

// study bands
export const STUDY_SKILL_MODES: {
  readonly LISTENING_SPEAKING: "listening_speaking";
  readonly READING_RECOGNITION: "reading_recognition";
  readonly WRITING: "writing";
};
export const STUDY_SKILL_MODE_VALUES: readonly string[];
export const STUDY_BAND_BOUNDS: Record<
  "listening_speaking" | "reading_recognition" | "writing",
  { readonly min: number; readonly max: number }
>; // 0.40/0.50, 0.40/0.45, 0.10/0.15

// srs.js additions
export const REVIEW_ITEM_TYPE_ALIASES: Readonly<Record<string, string>>;
export function normalizeReviewItemType(value: unknown): string | null;

// ROUTE_PATTERNS additions (index.js + index.d.ts)
//   studyQueue: "/v1/study/queue"
//   goalRouterPreview: "/v1/goal-router/preview"
```

Consumers: 39/40/41/42/44 (`isMastered`, `getStudiedSet`); 43/44 (`getStudiedSet` whitelist/context
snapshot); backend composer (`isMastered`, `STUDY_BAND_BOUNDS`); all review paths
(`normalizeReviewItemType`).

### `packages/shared-types/src/index.ts` (35-1, dependency-free, additive)

```ts
export type SkillDimension =
  "audio_spoken" | "digital_recognition" | "handwriting" | "grammar_usage";
export type StudySkillMode = "listening_speaking" | "reading_recognition" | "writing";

export interface LoopPreviewBand {
  skillMode: StudySkillMode;
  min: number;
  max: number;
}
export interface LoopPreviewItem {
  itemType: string;
  itemId: string;
  front: string;
  back: string;
  skillDimension: SkillDimension | null;
  hskLevel: number | null;
}
export interface LoopPreview {
  track: LearningTrack;
  title: string;
  summary: string;
  composition: LoopPreviewBand[];
  sampleItems: LoopPreviewItem[];
}
export interface LoopPreviewResponse {
  standardHsk: LoopPreview | null;
  fastCasual: LoopPreview | null;
}
export interface LoopPreviewProvider {
  readonly track: LearningTrack;
  getPreview(): Promise<LoopPreview | null>;
}
export interface LoopPreviewProviderMap {
  standardHsk: LoopPreviewProvider | null;
  fastCasual: LoopPreviewProvider | null;
}

export type StudyQueueItemKind =
  | "word_recognition"
  | "word_production"
  | "audio_intro"
  | "chunk_frame"
  | "grammar_pattern"
  | "writing_subset_character"
  | "radical_char";
export interface FormulaicChunkFrame {
  frame: string;
  pinyin: string;
  gloss: string;
}
export interface StudyQueueItem {
  key: string; // `${itemType}:${itemId}` (or `:${skillDimension}` when dimensioned)
  itemType: string; // SRS_ITEM_TYPES member | "character" | "grammar"
  itemId: string;
  skillDimension: SkillDimension | null;
  skillMode: StudySkillMode;
  kind: StudyQueueItemKind;
  hskLevel: number | null;
  front: string;
  back: string;
  pinyin?: string | null;
  meaning?: string | null;
  chunkFrame?: FormulaicChunkFrame;
  interleaveGroup?: string | null;
}
export interface StudyQueueBlock {
  skillMode: StudySkillMode;
  lane: "review" | "quiz";
  items: StudyQueueItem[];
}
export interface StudyQueueBand {
  skillMode: StudySkillMode;
  count: number;
  ratio: number;
  inBounds: boolean;
}
export interface StudyQueueResponse {
  activeTrack: LearningTrack | null;
  skillWeights: Record<StudySkillMode, { min: number; max: number }>;
  bands: StudyQueueBand[];
  blocks: StudyQueueBlock[];
  degraded: boolean;
}

// additive on existing quiz interfaces
// ComprehensionQuestion (backend type) + QuizQuestion/QuizAttemptAnswer (shared):
//   answerMode?: "choice" | "typed"; acceptedAnswers?: string[];
//   failedItemType?: string | null; failedItemId?: string | null;
```

Consumers: 38 (`LoopPreview` adapter), FE `useLoopPreviews`/`GoalRouterPreviewStep`, FE
`useDailyPlan`/`DailyPlanStrip`, `GET /v1/study/queue`.

### Routes, errors, ownership

| Surface       | Key / path                                                                    | Guard                                     | Shape / notes                                                                                                                                    | Owner                         |
| ------------- | ----------------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- |
| Study queue   | `ROUTE_PATTERNS.studyQueue` → `GET /v1/study/queue?limit=10..50` (default 20) | `OptionalAuthGuard, RequireToneGateGuard` | 200 `StudyQueueResponse`; 400 `VALIDATION_ERROR`; 403 `TONE_GATE_REQUIRED`; 500 `LOAD_FAILED` envelope; OpenAPI path + parity test               | `modules/study` (35-5/6/7)    |
| Loop preview  | `ROUTE_PATTERNS.goalRouterPreview` → `GET /v1/goal-router/preview`            | none (public, read-only)                  | 200 `LoopPreviewResponse` (`{ standardHsk: LoopPreview, fastCasual: null }` in 35); 500 envelope; OpenAPI path (+1 path, 65→66; landed in 35-13) | `modules/goal-router` (35-13) |
| Review items  | `GET /v1/review/items` (unchanged path; `ROUTE_PATTERNS.reviewItems`)         | `RequireAuthGuard`                        | exact canonical type match; `word` supported; dimension-aware SRS key                                                                            | `modules/review` (35-3)       |
| Review result | `POST /v1/review/result` (unchanged path; `ROUTE_PATTERNS.reviewResult`)      | `RequireAuthGuard`                        | `source: "quiz_failure"` now accepted (internal call); `audio_spoken` rows update mastery columns                                                | `modules/review` (35-2/35-4)  |
| Quiz answer   | `POST /v1/quiz/attempts/:id/answers` (`ROUTE_PATTERNS.quizAttemptAnswer`)     | unchanged                                 | optional `failedItemType`/`failedItemId` (validated ∈ `SRS_ITEM_TYPES`); typed comprehension grading                                             | `modules/quiz` (35-4/35-11)   |
| Migration     | `20261219090000_add_srs_mastery_columns`                                      | —                                         | `SrsCardState`: `stabilityDays`, `productionSuccessCount`, `productionSessionCount`, `lastProductionAt`                                          | 35-2                          |
| Migration     | `20261219091000_add_quiz_answer_failed_item`                                  | —                                         | `QuizAttemptAnswer`: `failedItemType`, `failedItemId` (nullable)                                                                                 | 35-4                          |

## Stories

One commit per story; scope token `story-35-M` (`feat(story-35-M): …`, docs-only `docs(story-35-M): …`).
The pack lands as one commit (`docs(epic-35): land plan pack for standard HSK loop` — `0c03a9dd`).
35-1 … 35-16 are landed (`completed`); the fifteen story SHAs are in the Commit column and the
35-16 close commit is the commit that carries this table.

| #     | Story                                                                                                                                                                                                                                                         | Status    | Commit       |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------ |
| 35-1  | Seam contracts — mastery, `LoopPreview`, route keys, study bands                                                                                                                                                                                              | completed | 6cbf1b9a     |
| 35-2  | Mastery schema + `audio_spoken` production accounting                                                                                                                                                                                                         | completed | e8ab706c     |
| 35-3  | Review item-type unification + `word` queue branch                                                                                                                                                                                                            | completed | 034807d0     |
| 35-4  | Quiz-failure → review wiring                                                                                                                                                                                                                                  | completed | fde2a80d     |
| 35-5  | Study-queue composer core: route, guard, bands, closed tracks, anti-grind                                                                                                                                                                                     | completed | 4aea7533     |
| 35-6  | Composer candidates I — recognition reachability, writing subset, grammar order                                                                                                                                                                               | completed | 3a819321     |
| 35-7  | Composer candidates II — PS-02 suppression, confusable interleaving, chunk frames + presentation                                                                                                                                                              | completed | deacf559     |
| 35-8  | Dashboard daily-plan strip                                                                                                                                                                                                                                    | completed | a62fe0f2     |
| ⏸     | **50 % pause point — story index 8 of 16 (after 35-8)** — first-half scope complete: contracts, mastery schema, review wiring repair, study-queue composer + guard, dashboard strip. Demo: guarded banded queue + all review queues non-empty + strip renders | —         | —            |
| 35-9  | Grammar authoring A — validator count rule + HSK 1 batch                                                                                                                                                                                                      | completed | a12765e4     |
| 35-10 | Grammar authoring B — HSK 2 batch to ≥ 148 + seed + level query                                                                                                                                                                                               | completed | 160160c9     |
| 35-11 | Q8 comprehension — typed answer + grading + P3→4 reachability                                                                                                                                                                                                 | completed | 90a87062     |
| 35-12 | Q8 comprehension FE view + A28(1) `ReviewPicker` split                                                                                                                                                                                                        | completed | 3e405f91     |
| 35-13 | `LoopPreview` endpoint + `standard_hsk` provider                                                                                                                                                                                                              | completed | 68ccc745     |
| 35-14 | Goal-router preview step consumes real providers                                                                                                                                                                                                              | completed | 96fee6ed     |
| 35-15 | AC9 writing-subset copy + no unbadged immersion control                                                                                                                                                                                                       | completed | bd4da819     |
| 35-16 | Verification artifact & close                                                                                                                                                                                                                                 | completed | close commit |

## Acceptance criteria

Evidence for every AC: [verification-artifact-35-16.md](verification-artifact-35-16.md) (measured
2026-12-18 on branch `epic-35-standard-hsk-loop` at the pre-close story HEAD `bd4da819`).

- [x] **AC1** For `standard_hsk`, the composed queue's blocks fall inside the three bands across a
      simulated week (property test over generated learner states). _Verify: 35-5 (seeded PRNG, 7
      compose calls per simulated week, integer bound comparison, `degraded` asserted explicitly)._
- [x] **AC2** No non-subset character can enter the writing queue — a seeded non-subset character is
      rejected. _Verify: 35-6 (`Character.isHskHandwritingSubset` query filter; seeded non-subset
      character never appears)._
- [x] **AC3** Recognition coverage: every HSK 1–2 word is reachable through `digital_recognition`.
      _Verify: 35-6 (test over L1–2 word ids; ordering hints never exclude)._
- [x] **AC4** Grammar patterns appear in level order (70/148 withdrawn — read as an ordering property
      over existing rows: no level-2 pattern before a level-1 one). _Verify: 35-6 (selector ordered
      `hskLevel asc, sortOrder asc`, after `phase1Passed`, capped at 1/3 of reading band); 35-9/35-10
      (authoring)._
- [x] **AC5** A queue request that would yield 100 % recognition is re-balanced rather than served.
      _Verify: 35-5 (allocation rebalancer when listening/speaking and writing candidates exist)._
- [x] **AC6** `track = fast_casual` produces none of these blocks — the composer is closed over the
      two tracks. _Verify: 35-5 (`activeTrack: "fast_casual"`, empty `bands`/`blocks`; one
      `switch (track)`)._
- [x] **AC7** A failed quiz answer creates a review item carrying `failedItemType` and `failedItemId`,
      and all four review item types yield non-empty sessions (integration test) — the two empty
      queues are gone. _Verify: 35-3 (four review-lane types + `word` non-empty), 35-4 (failed answer
      creates a due review item; `quiz_failure` source accepted; correct/legacy answers none)._
- [x] **AC8** Q8 renders with at least one typed answer, and a learner can pass P3 comprehension and
      reach P4. _Verify: 35-11 (5 questions, ≥ 1 typed, server-side grading; fixture known-word ratio
      ≥ 0.9 + passed comprehension → `phase4Unlocked: true`), 35-12 (`ComprehensionQuestionView`
      renders typed input and submits; registered under `comprehension`)._
- [x] **AC9** The Standard HSK review surfaces carry the writing-subset copy
      "Official HSK 1–2 Writing Subset: 100 chars (80% of study focuses on recognition)" and the dead
      "Switch to Immersion" link is removed or badged "Mid-Size Roadmap" so v1 has no dead link.
      _Verify: 35-15 (`WRITING_SUBSET_COPY` exact string with en dash, rendered only when
      `phaseGate.track === "standard_hsk"`; assertion that no control matches `/immersion/i` exists)._
- [x] **AC10** PS-02 beginner audio suppression: any HSK 1–2 item marked audio-and-meaning mastered
      (`audio_spoken` mastered via `isMastered`) is excluded from beginner Pinyin and isolated
      audio-intro drills — asserted on a queue built from a mastered profile. _Verify: 35-7
      (`isMastered` audio_spoken items excluded from `audio_intro`; production prompts remain)._
- [x] **AC11** ≥ 148 HSK 1–2 grammar patterns are authored and queryable by level; if not reached,
      the gap is deferred to EXP-01 with the measured shortfall recorded — never left as an unowned
      promise. _Verify: 35-9 (validator count rule + HSK 1 batch), 35-10 (total ≥ 148,
      `GET /v1/grammar/patterns?hskLevel=1|2` returns ≥ 148 across levels)._ **Measured at close:**
      153 patterns (L1 60 · L2 88 · L3 2 · L4 3) = 148 HSK 1–2 — **no EXP-01 shortfall** (target
      reached exactly).
- [x] **AC12** A learner retrieval turn returns in **< 300 ms** for formulaic chunks; the 60–80 h
      deliberate spoken-output figure for HSK 3–4 is recorded as a research note, not a v1 gate.
      _Verify: 35-7 (chunk frames emitted; chunk-drill presentation requirement recorded — the
      < 300 ms figure is a learner-retrieval presentation budget, not an API latency assertion; no
      latency test; research note recorded below)._
- [x] **AC13** `isMastered` and `getStudiedSet` are exported from `packages/shared-constants` with the
      locked `audio_spoken` predicate (stability ≥ 21 days, ≥ 3 successful productions across ≥ 2
      sessions); a contract test pins the predicate, and Epics 39/40/41/42/44 import the shared
      exports rather than declaring local copies. _Verify: 35-1 (mastery contract test + barrel
      identity), 35-2 (mastery seam write-path test), 35-16._
- [x] **Close:** Tier 1 + Tier 2; verification artifact with the band property test, the non-subset
      rejection evidence and the mastery-seam contract test; `npm run epic:close -- --check --epic 35`
      clean. _Verify: 35-16._

**Research note (AC12).** The 60–80 h deliberate spoken-output figure for HSK 3–4 is recorded as a
research note only; the < 300 ms figure is a learner-retrieval presentation budget (frame rendered
whole, no staged word-by-word build), not a server response time and not a gate.

## Deferrals

- Real `fast_casual` `LoopPreviewProvider` adapter + both-real integration test -> **epic 38**.
- FSRS-weighted ordering and true stability scheduling (writing into `stabilityDays`) -> **epic 45**.
- Writing canvas / handwriting SRS dimension in the queue -> **epic 36**.
- Weekly speaking target rail on the dashboard -> **epic 37**; speaking timer/prompts -> **epic 37**.
- Pinyin removed from default textbook dialogues -> **epic 39**.
- Grammar shortfall (< 148) -> **EXP-01** (measured record in this README).
- Grammar-pattern SRS rating / `grammar_usage` SRS item type -> **not v1** (`SRS_ITEM_TYPES` stays
  closed at 5).
- Formulaic chunks promoted to a seeded dataset/table -> **not v1** (module constant
  `chunk-frames.ts`).
- `ReviewLog` writer for ratings -> **not v1** (`SrsCardState` is the live SRS; legacy model
  untouched).
- < 300 ms retrieval instrumentation as a measured gate, 60–80 h deliberate spoken-output -> **research
  note only, not a gate**.
- S-04 "Home & Daily Queue" page / S-08 queue homes -> **not v1** (deferred per
  `page-archetypes.md`).
- FE `word` review card beyond the pinyin-step alias -> **epic 36/45** if a dedicated card is wanted.

## Edge cases

- **Guest / no identity:** queue route with a valid tone-gate token → 200 with `activeTrack: null`,
  empty blocks (no SRS, no fabrication); without token → 403 `TONE_GATE_REQUIRED`; strip not rendered
  for guests; preview endpoint public (guest wizard works).
- **No track chosen (registered):** `activeTrack: null`, empty blocks, 200 → strip empty state with
  goal-router CTA. `fast_casual`: empty blocks + strip hidden (AC6).
- **Empty pools / short bands:** spill in band order, `degraded: true`, partial bands reported with
  `inBounds: false`; never 500. `limit` outside 10–50 → 400 `VALIDATION_ERROR`.
- **Rounding:** largest-remainder keeps every non-degraded band in bounds (compare `count*100` against
  bounds×n, no float).
- **Word with multiple HSK tags:** deduped by wordId; HSK 1–2 membership if any tag ∈ {1,2}. Word with
  `skillDimension: null` legacy row: treated as unstudied for `digital_recognition` selection;
  `isMastered` false.
- **Mastery boundaries:** `stabilityDays` 20.99 false / 21 true; 2 productions false / 3 true; two
  productions on the same UTC day = 1 session → false; `again` resets `stabilityDays` to 0 but
  counters stay; non-`audio_spoken` and null dimension → false.
- **PS-02:** mastered item excluded only from `audio_intro`; still eligible for production prompts;
  empty `audio_intro` pool just shrinks the band.
- **Interleaving:** group size 1 unaffected; never crosses bands; no interleaving for
  non-cluster/homophone items.
- **Quiz failure:** legacy client omitting `failedItemType`/`failedItemId` → null columns, no review
  item, no error; unknown item type → 400 `VALIDATION_ERROR`; correct answer with fields → columns
  stored, no rating; failed answer on an already-due item → `again` resets interval to 1d, source
  `quiz_failure`.
- **Comprehension:** passage missing/empty → existing error path; typed answer normalisation (NFKC,
  trim, collapse spaces); one typed question even when the passage yields fewer usable sentences
  (fallback typed prompt built from the same sentence); gate reachable only when both legs
  (known-word ratio ≥ 0.9, comprehension ≥ 0.6) hold.
- **Preview:** endpoint returns `fastCasual: null` → per-slot `Empty`; network error → `Alert` +
  retry; preview never writes `PhaseGate.track`/`LearnerTrackHistory`; commit unchanged.
- **Loading / error / offline:** strip and preview expose loading skeletons + retry; review/quiz keep
  existing `LoadingScreen`/`ErrorScreen`/`GuestUpsell`; API failures never blank the dashboard
  (section-level `Alert`).
- **Migration:** additive with defaults; existing rows valid; deploy only, never reset; rollback =
  forward fix.

## Design note (UI epics only)

**Designer:** UIUX Designer · **Date:** 2026-12-18
**Set check:** every shared/spine component named in the brief exists in `.github/component-registry.json`
or `@coji831/spine-react` with `storybook.storyFile` + `storybook.states` (spine queries confirmed for
`Box`, `Badge`, `Chip`, `Skeleton`, `Empty`, `Alert`, `Input`, `Button`, `Progress`). Existing feature
components exist in their feature folders (registry scope D1). Two new feature containers are added; no
new generic component, token, measure, registry entry or page archetype. **No page stories or page
shells.**

**State vocabulary (closed, registry/spine):** `default`, `hover`, `focus-visible` (spine `focus`),
`active` (spine `pressed`), `disabled`, `loading`, `empty`, `error`, `edge`; lane variants `guest`,
`gated`. Registry story labels (`variant-catalog`, `with-*`) remain existing coverage; no new state
names.

### 1. Archetype confirmation per surface

| Surface                                       | Route / host                                                                                       | Archetype                                                              | Mode / chrome                                                   | Confirmation                                                                                                                                                                                     |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Dashboard daily-plan strip (`DailyPlanStrip`) | `/` and `/dashboard`, inside `DashboardSections` → `PageShell archetype="overview"` → `PageStack`  | existing **`overview`** (960px)                                        | Browse: expanded rail, standard top bar                         | Strip is one section inside the existing overview anatomy (after `PageHeader`, `ToneDemoCard`); `DashboardGuest` and `DashboardWelcome` untouched. No new shell/anatomy.                         |
| Review route (AC9 copy surface)               | `/practices/review` (entry) · `/practices/review?type=…&filter=…` (session), existing `ReviewPage` | existing **`overview`** (picker entry) / **`detail`** (session, 620px) | Browse entry / Focus session (collapsed rail, recessed top bar) | Existing `pageChrome.ts` query rule already declares both; copy is a static line only. A28(1): `ReviewPicker` lives only on the `ReviewPage` overview entry; `ReviewView` picker branch removed. |
| Quiz session route                            | `/practices/quiz?type=comprehension`, existing `QuizSessionPage` / `QuizRouter`                    | existing **`detail`** (620px)                                          | Focus: collapsed rail, recessed top bar                         | Existing session skeleton (Progress/timer, flat task card, feedback/complete). Comprehension registers under `comprehension` in `QUESTION_VIEWS` + phase-3 `PHASE_CONFIGS`; no new route.        |
| Goal-router preview step                      | `/learn/goal-router`, existing `GoalRouterPage` / `GoalRouterWizard` → `GoalRouterPreviewStep`     | existing **`wizard`** (720px)                                          | Focus: collapsed rail, recessed top bar                         | Existing wizard step anatomy (step position text, step body, controls); preview is read-only and sits above unchanged `GoalRouterCommitArea`.                                                    |

**Tier law:** all three preview surfaces (`DailyPlanStrip`, review picker entry, goal-router preview
step) are **preview** tier; routed sessions (review session, quiz session) are **detail** tier. **No
peek** anywhere (every Epic 35 surface has a task/next action; peek is only for taskless navigators such
as the lexical hub).

### 2. Component tables per surface

#### Surface 1 — Dashboard daily-plan strip (preview)

| component                                                             | tier    | states                                                                                                            | exists where                                                                                      |
| --------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `DailyPlanStrip` (new container)                                      | preview | `default`, `loading`, `empty`, `error`, `gated`, `disabled` (Start while loading), `edge`; guest not rendered     | new feature container: `features/dashboard/components/` (ToneDemoCard pattern; no registry entry) |
| `Box` (`variant="card"`)                                              | preview | `default`, `loading`, `empty`, `error`, `gated`, `edge`                                                           | spine (`@coji831/spine-react`; registry ✓)                                                        |
| `Badge` (`standard_hsk`)                                              | preview | `default` (static)                                                                                                | spine (registry ✓)                                                                                |
| `Chip` (band meta + item count)                                       | preview | `default` (non-interactive meta; `hover`/`focus-visible`/`active`/`disabled` only if an interactive Chip is used) | spine (registry ✓)                                                                                |
| `Button` (secondary Start; ghost tone-gate / try-again / goal-router) | preview | `default`, `hover`, `focus-visible`, `active`, `disabled`, `loading`                                              | shared (`shared/components`; registry ✓)                                                          |
| `Skeleton`                                                            | preview | `loading`                                                                                                         | spine (registry ✓)                                                                                |
| `Empty`                                                               | preview | `empty` (no-track, gated), `default`/`with-action`                                                                | spine (registry ✓)                                                                                |
| `Alert` (`tone="error"`)                                              | preview | `error`                                                                                                           | spine (registry ✓)                                                                                |
| `Icon`                                                                | preview | `default` (decorative, `aria-hidden`)                                                                             | shared (registry ✓)                                                                               |

Explicitly **no `Progress`** (no completion state in `StudyQueueResponse`; do not fabricate one).

#### Surface 2 — Review route (entry preview / session detail)

| component                                             | tier             | states                                                                                      | exists where                                               |
| ----------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `PageHeader`                                          | preview          | `default` (h1 "Review" + description)                                                       | shared (registry ✓)                                        |
| `PageStack`                                           | preview / detail | `default`                                                                                   | shared (registry ✓)                                        |
| `WRITING_SUBSET_COPY` (static line, no new component) | preview / detail | `default` when `phaseGate.track === "standard_hsk"`; absent for `fast_casual`/`null`        | new constant in `features/review/constants/`               |
| `ReviewPicker`                                        | preview          | `default`, `hover`, `focus-visible`, `active`, `disabled`, `loading`, `empty`, `error`      | existing feature component (`features/review/components/`) |
| `ReviewView`                                          | detail           | `loading`, `error`, `empty`, `edge` (complete), `guest` (session-local; auth expiry upsell) | existing feature component                                 |
| `ReviewCard`                                          | detail           | `default`, `hover`, `focus-visible`, `active`, `disabled` (existing steps/rating)           | existing feature component                                 |
| `ReviewComplete`                                      | detail           | `default`, `edge` (guest register primary vs `Review Again` primary)                        | existing feature component                                 |
| `Progress`                                            | detail           | `default`, `empty`                                                                          | spine (registry ✓)                                         |
| `Button`                                              | preview / detail | `default`, `hover`, `focus-visible`, `active`, `disabled`, `loading`                        | shared (registry ✓)                                        |
| `Box` / `Badge`                                       | detail           | `default`                                                                                   | spine (registry ✓)                                         |
| `Input` / `RadioGroup`                                | detail           | `default`, `focus-visible`, `disabled`, `error` (existing card steps)                       | spine (registry ✓)                                         |
| `LoadingScreen`                                       | detail           | `loading`                                                                                   | shared (registry ✓)                                        |
| `ErrorScreen`                                         | detail           | `error`, `edge`                                                                             | shared (registry ✓)                                        |
| `GuestUpsell`                                         | detail (gated)   | `guest` (session expired → sign in)                                                         | shared (registry ✓)                                        |

#### Surface 3 — Quiz session route (detail)

| component                                               | tier   | states                                                                                                                   | exists where                                                                                        |
| ------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `ComprehensionQuestionView` (new container)             | detail | `default`, `hover`, `focus-visible`, `active`, `disabled`, `loading`, `empty`, `error`, `edge` (typed / choice / graded) | new feature container: `features/quiz/components/formats/` (format-view pattern; no registry entry) |
| `Input` (typed answer)                                  | detail | `default`, `focus-visible`, `disabled`, `error`                                                                          | spine (registry ✓)                                                                                  |
| `Button` (submit / retry)                               | detail | `default`, `hover`, `focus-visible`, `active`, `disabled`, `loading`                                                     | shared (registry ✓)                                                                                 |
| `Box`                                                   | detail | `default`, `edge` (inline outcome pass/fail if shell uses it)                                                            | spine (registry ✓)                                                                                  |
| `Alert`                                                 | detail | `error` (inline submit error)                                                                                            | spine (registry ✓)                                                                                  |
| `Empty`                                                 | detail | `empty` (no questions + exit action)                                                                                     | spine (registry ✓)                                                                                  |
| `Spinner`                                               | detail | `loading`                                                                                                                | spine (registry ✓)                                                                                  |
| `MultipleChoiceView` (choice branch)                    | detail | `default`, `hover`, `focus-visible`, `active`, `disabled`                                                                | existing feature component (`features/quiz/components/`)                                            |
| `FeedbackView` (graded state)                           | detail | `default`, `edge` (correct/incorrect)                                                                                    | existing feature component — **router-level FEEDBACK phase; see defect below**                      |
| `Progress` (existing "Question 4 of 5")                 | detail | `default`                                                                                                                | spine (registry ✓)                                                                                  |
| `RadioGroup` (inside `MultipleChoiceView`)              | detail | `default`, `disabled`                                                                                                    | spine (registry ✓)                                                                                  |
| `LoadingScreen` / `ErrorScreen` (existing `QuizRouter`) | detail | `loading` / `error`, `edge`                                                                                              | shared (registry ✓)                                                                                 |

#### Surface 4 — Goal-router preview step (preview; wizard)

| component                                                | tier            | states                                                                                              | exists where                                                    |
| -------------------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `GoalRouterPreviewStep`                                  | preview         | `default`, `loading`, `empty`, `error`, `edge` (+ guest allowed, read-only)                         | existing feature container (`features/goal-router/components/`) |
| `Box` (`variant="card"` loop card)                       | preview         | `default`, `loading`, `empty`, `error`                                                              | spine (registry ✓)                                              |
| `Badge` (track)                                          | preview         | `default`                                                                                           | spine (registry ✓)                                              |
| `Chip` (band meta)                                       | preview         | `default` (non-interactive)                                                                         | spine (registry ✓)                                              |
| `Empty` (null provider slot; both-null)                  | preview         | `empty`, `default` (existing `PREVIEW_EMPTY_*` copy; per-slot copy pinned in goal-router constants) | spine (registry ✓)                                              |
| `Icon`                                                   | preview         | `default` (decorative)                                                                              | shared (registry ✓)                                             |
| `Skeleton`                                               | preview         | `loading`                                                                                           | spine (registry ✓)                                              |
| `Alert`                                                  | preview         | `error`                                                                                             | spine (registry ✓)                                              |
| `Button` (ghost "Try again" only)                        | preview         | `default`, `hover`, `focus-visible`, `active`, `disabled`, `loading`                                | shared (registry ✓)                                             |
| `GoalRouterCommitArea` (unchanged; outside preview step) | detail (commit) | existing states; `guest` sign-in path unchanged                                                     | existing feature component                                      |

### 3. State lists per surface

- **Surface 1 — Dashboard strip:** `default` populated (`h2` "Today's standard plan", `Badge
standard_hsk`, item-count + band `Chip`s with percentages as text, secondary Start) ·
  `hover`/`focus-visible`/`active` on `Button` (and interactive `Chip` only if used; meta chips are
  non-interactive) · `disabled` Start while loading · `loading` `Skeleton` card with `aria-busy="true"`
  · `empty` no track (`activeTrack: null`) → `Empty` "Choose your study track" + secondary `Button` →
  `learn_goal_router`; `fast_casual` → strip not rendered · `gated` 403 `TONE_GATE_REQUIRED` → `Empty`
  "Pass the tone check to open your study queue" + ghost `Button` "Take the tone gate" →
  `learn_tone_gate` · `error` `Alert tone="error"` + ghost `Button` "Try again" · `edge` `degraded:
true` band shortfall shows server band values (never fabricated 45/42.5/12.5) with a text note, not
  an error · `guest` not rendered.
- **Surface 2 — Review:** `default` entry picker / active session (eyebrow, "x of y", `ReviewCard`,
  `Progress`) · `hover`/`focus-visible`/`active` existing `Button`, `RadioGroup`, `Input`; copy is
  static · `disabled` existing rating/submit controls · `loading` `LoadingScreen` "Loading review
  items..." · `empty` "No items available" + primary `Button` "Try Again" (existing); picker empty
  existing · `error` `ErrorScreen` + retry; auth failure → `GuestUpsell` "Your session expired" ·
  `edge` `ReviewComplete` (one primary: `Review Again` or guest register CTA); `totalItems === 0`;
  copy shown only for `standard_hsk`, absent for `fast_casual`/`null` · `guest` session-local review
  allowed (BM-1), persistence ask once at completion; copy absent unless `standard_hsk`.
- **Surface 3 — Quiz comprehension:** `default` typed question (labeled `Input` empty, Submit disabled
  until non-empty; choice branch `MultipleChoiceView`) · `hover`/`focus-visible`/`active` `Input`,
  `Button`, radio options · `disabled` Submit until non-empty; `aria-disabled` while submitting to keep
  focus · `loading` submit `Button loading` / `Spinner`; `QuizRouter` LOADING existing · `empty` no
  questions → `Empty` + exit action · `error` inline `Alert tone="error"` + ghost retry; page-level
  `ErrorScreen` (existing `QuizRouter` ERROR) · `edge` graded via existing `FeedbackView` (router
  `FEEDBACK` phase, correct/incorrect in words + `Icon`); 5 questions with ≥1 typed (last slot); pass
  threshold 0.6; Enter guarded against IME composition; heading focus on question swap; single
  `role="status"` in `QuizSessionPage` announces. No new guest lane in this story.
- **Surface 4 — Goal-router preview step:** `default` populated loop card per loop (h3, track `Badge`,
  summary, band `Chip`s, 4–6 sample rows) · `hover`/`focus-visible`/`active` retry `Button` only; no
  commit control in step · `disabled` retry while in-flight if applicable; commit disabled states
  remain in `GoalRouterCommitArea` · `loading` two `Skeleton` cards with `aria-busy` · `empty` null
  provider slot → honest `Empty`; both-null → single existing `Empty` · `error` `Alert tone="error"` +
  ghost `Button` "Try again" · `edge` `fast_casual` slot null in 35 (Epic 38 adapter); preview is
  read-only (no decision POST, no storage write) · `guest` allowed — wizard/preview is guest-usable via
  public read-only `GET /v1/goal-router/preview`; commit/sign-in stays in existing
  `GoalRouterCommitArea`.

### 4. A11y / focus / keyboard notes

- **Dashboard strip:** one `h1` remains `PageHeader` ("Welcome back"); strip is `<section
aria-labelledby="daily-plan-title">` with `h2`; band percentages are text inside `Chip`s; loading
  sets `aria-busy` on the section; focus-visible rings on every `Button` (and interactive `Chip`);
  **one-primary-CTA law** — PageHeader keeps the only primary, all strip actions are secondary/ghost;
  gated/empty/error have text + icon, never colour alone; no `Progress`; no new landmark wrapper.
- **Review:** entry has one `h1` (`PageHeader` "Review"); session detail focus chrome unchanged (glyph
  is the card's focal `h1`/heading per existing ReviewView); copy is static and non-interactive;
  `ReviewComplete` keeps one primary and text-labelled ratings; `GuestUpsell`/`ErrorScreen`/
  `LoadingScreen` existing; focus order unchanged; no colour-only rating indications.
- **Quiz:** `ComprehensionQuestionView` mirrors `DictationQuestionView` contracts — `Box variant="dark"
role="group" aria-label="Comprehension question"`, `aria-busy` while submitting; labelled `Input`
  (`<label htmlFor>`), Enter submits with IME composition guard (`isComposingKey`), `aria-disabled` +
  early return during submit, heading ref focused on question swap (`tabIndex={-1}`), no local live
  region (existing session `role="status"` announces); feedback in words + `Icon`; keyboard order
  matches visual order; touch targets ≥ `--size-touch`.
- **Goal-router preview:** step changes announced in the wizard live region; focus moves to the new
  step heading (existing wizard contract); preview cards are read-only (no commit/focus trap); retry
  `Button` focus-visible; `Empty` gives a next step; no colour-only state.
- **No dead `/immersion` control:** case-insensitive grep across `apps/frontend/src` returned **0
  matches**; AC9 closes on an assertion test that no control matches `/immersion/i` (or any present
  control is badged "Mid-Size Roadmap").

### 5. Anti-slop check

Confirmed for the Epic 35 additions: **no gradient, glass/backdrop-filter, glow/blur, emoji, decorative
animation/transition, raw shadows, or hardcoded colour/spacing/font values** — all surfaces compose
existing registry/spine components and token utilities only. Evidence checked: `uiux-fundamentals.md`
§3 checklist; brief component lists and sketches; registry/spine component contracts; `design-audit`
run against `DashboardSections.tsx`, `GoalRouterPreviewStep.tsx`, `ReviewView.tsx`, and
`features/quiz/components/formats/` (no slop/hardcoded findings; one pre-existing `uniform gap rhythm`
warning in `ReviewView.tsx`). Pre-existing debt noted, not introduced: `ReviewComplete.tsx` contains a
🎉 emoji (`review-complete__emoji`) — if 35-15 edits that file for AC9 copy, leave it unchanged or
remove it as a pre-existing slop fix, never add emoji. Existing `ReviewView.tsx` raw `<div>` state
wrappers are pre-existing; new containers must use `Box`.

### 6. Two new containers — registry status

| Container                                                         | Pattern followed                                                                                                             | Registry entry needed?                                                                                                                                                   |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DailyPlanStrip` (`features/dashboard/components/`)               | `ToneDemoCard` container pattern (feature folder, composes registry/spine primitives, reads `useDailyPlan` in the feature)   | **No** — feature container per registry scope D1; no new generic primitive. Add a component story/props-based state surface alongside it (no hooks/services in stories). |
| `ComprehensionQuestionView` (`features/quiz/components/formats/`) | `DictationQuestionView` / `ClozeQuestionView` visual-shell + format-view pattern, `MultipleChoiceView` for the choice branch | **No** — feature container in the existing `formats/` folder.                                                                                                            |

No component in this epic **does** need a registry entry; all composed primitives already have registry
rows + stories.

### 7. AC9 copy line and render locations

```ts
// apps/frontend/src/features/review/constants/ — single source
WRITING_SUBSET_COPY =
  "Official HSK 1–2 Writing Subset: 100 chars (80% of study focuses on recognition)";
```

- **Exact string:** en dash `–` in `1–2` (U+2013); colon after "Subset"; parentheses around "80% of
  study focuses on recognition".
- **Render 1:** `/practices/review` overview entry, as a static text line directly beneath the existing
  `PageHeader` description (inside `PageStack`, before `ReviewPicker`). No new component; `PageHeader`
  keeps its existing title/description/no CTA.
- **Render 2:** `ReviewComplete`, as a static text line in the completion summary (above the CTA
  cluster), same constant.
- **Gate:** render only when `phaseGate.track === "standard_hsk"` (`PhaseGate.track?: LearningTrack |
null` in `packages/shared-types`); absent for `fast_casual` and `null` (including guests without a
  track). No new hook/service — existing `usePhaseGate` supplies the value.

### Brief defect returned

1. **Surface 3 / `FeedbackView` placement (non-blocking; recommendation adopted):** the brief lists
   existing `FeedbackView` as a child composed by `ComprehensionQuestionView`. In the existing quiz
   architecture `FeedbackView` is rendered by `QuizRouter` on `phase === "FEEDBACK"` and reads
   `useQuizSessionStore`; format views (`DictationQuestionView`, `ClozeQuestionView`) do not embed it —
   they render the question and the router swaps to `FeedbackView` after submit. **Recommendation:**
   keep `FeedbackView` as the existing router-level graded state and do **not** nest it inside
   `ComprehensionQuestionView`; if the visual shell needs an inline graded snapshot for its story,
   mirror `DictationQuestionView`'s `outcome` `Box variant="pass" | "fail"` instead. Add the
   comprehension strategy to the existing feedback strategy sets/copy as part of 35-12. Also note
   `MultipleChoiceView` is a zero-prop store-connected view (not a props shell): reuse it as the choice
   branch as-is; no props refactor/registry entry unless the builder extracts a feature-local shell. No
   block to the set.

**preview gate: accepted by owner recommendation policy (2026-12-18)**

## Verification (at close)

Filled at 35-16 (`docs/epics/epic-35/verification-artifact-35-16.md`); measured on
`epic-35-standard-hsk-loop`.

| Gate   | Command                                            | Result                                                                                                                                                                                                             |
| ------ | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tier 1 | `npm run format:check:changed`                     | PASS — every changed file formatted (per-story runs recorded in each story doc)                                                                                                                                    |
| Tier 1 | `npm run lint`                                     | PASS — 0 errors, 30 pre-existing frontend warnings                                                                                                                                                                 |
| Tier 1 | `npm run build`                                    | PASS — all workspaces build (shared-utils, backend `tsc` + openapi copy, frontend `tsc -b && vite build`)                                                                                                          |
| Tier 1 | `npm test`                                         | superseded by `npm run test:full` (Gate 6); per-story changed-scope runs recorded in each story doc                                                                                                                |
| Tier 1 | `npm run check:commit-message`                     | PASS — 17 commits over `main` (`0b1df512`): 16 at the pre-close HEAD + the close commit; 0 findings, 2 warnings                                                                                                    |
| Tier 2 | `npm run test:full`                                | PASS — re-measured at close: backend 187 files / 1962 tests; frontend 208 files / 1603 tests                                                                                                                       |
| Tier 2 | `npm run typecheck --workspace=@mandarin/backend`  | PASS — `tsc --noEmit`, exit 0                                                                                                                                                                                      |
| Tier 2 | `npm run check:module-boundaries`                  | PASS — boundaries clean; naming guard clean                                                                                                                                                                        |
| Tier 2 | Gate 12 — backend-audit                            | PASS at close on the automated guards (docs-only close commit; no production code changed): OpenAPI parity + optional-auth coverage + additive-migration shape 5 files / 38 tests, `check:module-boundaries` clean |
| Tier 2 | `npm run check:doc-links`                          | PASS — 127 current · 127 baseline · 0 new · 0 stale · 789 scanned · ok                                                                                                                                             |
| Tier 2 | `npm run generate:system-map` → `check:system-map` | PASS — `docs/README.md` + `docs/coverage.md` regenerated; `apps/backend/docs/design.md` 22/22 modules (incl. `study`)                                                                                              |
| Tier 2 | `npm run epic:close -- --check --epic 35`          | PASS — 1 epic folder in scope, 0 findings (no mandatory-field `TBD`, no unticked AC on a completed story)                                                                                                          |

No shortfall: AC11 reached **148 HSK 1–2 grammar patterns exactly** (153 total authored — L1 60 ·
L2 88 · L3 2 · L4 3), so the EXP-01 fallback was not invoked. Full evidence, residual risk and
carry-forward: [verification-artifact-35-16.md](verification-artifact-35-16.md).

## Risks / builder notes

1. **Migrations:** hand-written additive SQL, filenames after `20261218010000`; `prisma migrate deploy`
   only — never `prisma migrate reset`. Update `prisma/schema.prisma` in the same commit.
2. **SRS key change (35-3):** every `srsByKey.get(...)` site must move to the new `srsKey(itemType,
itemId, skillDimension ?? null)` helper; a same-word different-dimension row collision test is
   required. `findByUserAndTypes` adds `"word"`; keep the `undefined` userId rejection.
3. **`typePrefix === "char"` removal:** `normalizeReviewItemType` is the single mapper; legacy URLs
   (`?type=pinyin`, `tones`, `radicals`, `char-radical`) still work through the alias map.
   `getDueCount` must use the same mapper.
4. **FE picker URL contract changes** to canonical values — update
   `ReviewPage`/`useReviewSources`/tests and `PHASE_CONFIGS` expectations; keep old aliases accepted
   server-side.
5. **OpenAPI parity tests:** OpenAPI has 65 paths today (`study-queue-openapi.test.ts` and
   `goal-router-openapi.test.ts` both assert 65; `/v1/goal-router/preview` is asserted undefined) —
   35-13 adds the preview path and asserts 66. Add `LoopPreview`/`LoopPreviewResponse` schemas
   (the study-queue parity test and `StudyQueueResponse` landed in 35-5).
6. **Guard wiring:** `RequireToneGateGuard` needs `ToneGatePassRepository`/`ToneGateTokenService` in
   the study module providers; copy the hermetic probe pattern from `require-tone-gate.http.test.ts`
   for the route-matrix queue-half test (`OptionalAuthGuard, RequireToneGateGuard`).
7. **Property test determinism:** seeded PRNG; 7 compose calls per simulated week; assert bounds with
   integer comparison; assert `degraded` semantics explicitly so a spill never silently passes the band
   invariant.
8. **`stabilityDays` semantics:** update to the new `intervalDays` on good/easy (max), reset 0 on
   again; count a new session on a **new UTC day**; document in `ReviewService` so Epic 45 can swap in
   real FSRS stability.
9. **Grammar authoring gates:** every segment `entityId` must resolve in `characters.json`/`words.json`
   (`ch_`/`w_`); `metadata.family` + `metadata.hskSource` non-empty; ≥ 3 examples; ids `gr_0022`…
   sequential. Check `apps/backend/scripts/verify/verify-seed-counts.ts` for a pinned grammar count and
   update it with the batch. `SRS_ITEM_TYPES` stays frozen (no `"grammar"` member).
10. **AC9 string is exact** — en dash in "1–2", "80%" literal: `"Official HSK 1–2 Writing Subset: 100
chars (80% of study focuses on recognition)"`.
11. **Comprehension FE:** adding `comprehension` to FE `StrategyType`/`QUESTION_VIEWS` renders an
    existing backend strategy — do not touch the 9 existing quiz formats (non-goal). The typed answer
    reuses `Input`; no new component in the registry.
12. **Pre-existing duplicate key** `ROUTE_PATTERNS.radicalsCharacters` (`index.js:37`/`:69`) — out of
    scope, do not "fix" in this epic (note only).
13. **`shared-types` has no test runner** — pin its contracts via typecheck/build and the backend
    OpenAPI parity tests, not a new test harness.
