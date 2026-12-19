---
purpose: "Epic 39 pack — Reader with Progressive Reveal: goal, scope, seam contracts, story table, acceptance criteria, deferrals, design note"
status: active
last-verified: 2026-12-19
type: planning
---

# Epic 39: Reader with Progressive Reveal

**Status:** active — planned 2026-12-19 on the binding text [`docs/planning/epics/epic-39.md`](../../planning/epics/epic-39.md), which wins on conflict. Carries MVP-10; absorbs the retired pre-rescope Epic 32 (suggestions). Depends on 27, 28, 35, 38 (all `completed`; `npm run epic:ready -- 39` is READY). Blocks 40, 41, 48 (release gate) and 49 (deferred); 47 follows transitively via 40 and 41.

## Goal

The reader's render mode becomes a server decision derived from the learner's track and mastery state, so the reader stops training the eye away from characters. `pinyin_assisted` serves early Fast Casual, `rolling_preview` adds inline pills only on `audio_spoken`-mastered words, and `clean_hanzi` (Standard HSK, and after the pivot in Epic 40) carries no permanent Pinyin. Tap-to-reveal, one-tap save and up to three dismissible recommendations complete the reader on the existing `readers` module.

## Scope

**In:**

- Three render modes resolved server-side from `track`, a pivot signal input and the mastery state (stories 39-1, 39-2, 39-4).
- Per-token pill eligibility through the shared `isMastered` predicate, with `Word.isFoundationalAnchor` used for ordering only (stories 39-2, 39-4).
- Word lookup with tone numbers, gloss and a server-derived `saveDimension`, and one-tap save through a readers route, `POST /v1/readers/words/{wordId}/save`, with no body (stories 39-3, 39-5).
- `WordPopover` reveal with TTS replay, the UI-FIX-05 tap hit area and the UI-FIX-04 first-visit coachmark with persisted dismissal (story 39-5).
- Up to three recommendations drawn from `getStudiedSet`, shown on the Browse dashboard only, with a stated reason and remembered dismissal (stories 39-6, 39-7).
- A `PivotSignal` input bound to a fixture that is `false` (story 39-1). The pivot itself is Epic 40.

**Out:**

- The pivot itself, the pivot threshold `PIVOT_MASTERED_SPOKEN_MIN` and the pinned Handwriting badge: Epic 40.
- IME drills: Epic 40.
- Dual-subtitle media: not v1.
- Generation of new passages: unchanged existing behaviour, not in this epic.
- A vector or embedding recommender: not v1. Recommendations are rule and score only, no LLM ranking.
- The recommendation strip inside the reader's Focus session: removed by A32, not v1.

### Premise corrections

Re-measured from the tree on 2026-12-19. The binding text is not edited; these corrections govern the plan.

1. **Mastery seam is landed (Epic 35).** `packages/shared-constants/src/mastery.js` exports `MASTERY_THRESHOLDS`, `isMastered`, `getStudiedSet`; barrel `packages/shared-constants/src/index.js:214`; types `packages/shared-constants/src/index.d.ts:229-248`; contract test `packages/shared-constants/src/__tests__/mastery.test.js`. The BR pre-answer "Mastery seam in the tree? Not yet" and its citation of `docs/planning/epics/epic-35.md:32-35` as pending are stale. Epic 39 imports only.
2. **The sentence pinyin line is gated, not unconditional.** `apps/frontend/src/features/readers/components/SentenceDisplay.tsx:213-224` renders the Pinyin line when `sentence.pinyin` contains Latin letters (guard at `:217`). Any passage whose payload carries Pinyin shows the line in every mode, which conflicts with AC2 for `clean_hanzi`. The mode gate (39-2 and 39-4) fixes it.
3. **No mode identifier exists in code.** A search of `apps/` and `packages/` finds no `mode`, `render_mode`, `pinyin_assisted`, `rolling_preview`, `clean_hanzi`, `PivotSignal`, `PIVOT_MASTERED_SPOKEN_MIN` or `pillEligible`. The concept is new. Wire values are the epic names. Research aliases (`week4_preview`, `clean_hanzi_pivot`, `month4_pivot_unlocked`, `/v1/study/reader/*`) are README-only aliases and never appear on the wire.
4. **The table is `SrsCardState`, not `UserItemState`.** `apps/backend/prisma/schema.prisma:460-496`, unique key `(userId, itemType, itemId, skillDimension)`. The rating write path is `POST /v1/review/result`, `apps/backend/src/modules/review/nest/review-nest.controller.ts:169`, body accepts optional `skillDimension` (`:179`, parsed `:190`). That route is unchanged and remains the review screen's rating write; the reader save uses its own route (Decisions).
5. **`Word.isFoundationalAnchor` is at `apps/backend/prisma/schema.prisma:534`.** The epic cites `:494`, which is inside the `SrsCardState` region.
6. **`SKILL_DIMENSIONS` has four members.** `packages/shared-constants/src/srs.js:14-19` (`audio_spoken`, `digital_recognition`, `handwriting`, `grammar_usage`); `SKILL_DIMENSION_VALUES` at `:22`. Reader saves use only `audio_spoken` and `digital_recognition`. `handwriting` and `grammar_usage` are not reader save targets.
7. **`WordPopover` has no save action today.** `apps/frontend/src/features/readers/components/WordPopover.tsx` shows pinyin and meaning with a "View Details" button (`:177-178`). Save is new work in 39-5.
8. **A32: the recommendation strip is Browse only.** No strip renders on the reader route. Source: `docs/planning/epics-25-49.md:176-177`. The strip is rendered by `apps/frontend/src/features/dashboard/components/DashboardWelcome.tsx` (Phase 1) and `apps/frontend/src/features/dashboard/components/DashboardSections.tsx` (authed phase 2+), which `apps/frontend/src/pages/dashboard/DashboardPage.tsx` selects by phase. Guests get `DashboardGuest`, which renders no strip; `DashboardPage.tsx` does not render the strip itself.
9. **AC7 target size.** The BR settles it: token floor `var(--size-touch)` (28px, `docs/guides/design/uiux-fundamentals.md:120`) in both axes, plus horizontal padding. 44px is WCAG AAA SC 2.5.5, not a repo gate.
10. **Spine gap: no `TokenizedText` or `TokenPopover`.** `apps/frontend/node_modules/@coji831/spine-react/dist/index.d.ts:1171` (version 0.10.0) exports `Badge`, `Card`, `Empty`, `Progress`, `Switch`, `TextLink`, `Tooltip` and others, but neither token component. Recorded as a spine scope question, not a local generic build. The reader keeps its own token and popover behind `WordPopover`.
11. **Known gap carried, not fixed:** `findPassages` has no identity predicate. `apps/backend/src/modules/readers/nest/readers-nest.controller.ts:120-127`. Recorded under Known gaps.
12. **Pivot.** Epic 39 takes a `PivotSignal` input bound to a fixture of `false`. It neither computes nor imports `PIVOT_MASTERED_SPOKEN_MIN`. Epic 40 swaps the binding.
13. **Readers route paths.** The BR pre-answer cites the readers routes at `packages/shared-constants/src/index.js:47-54`. Re-measured, the `ROUTE_PATTERNS` readers entries are at `packages/shared-constants/src/index.js:60-67`. The readers controller is `apps/backend/src/modules/readers/nest/readers-nest.controller.ts` (a `nest/` folder, not `services/`).
14. **Mastery contract test location.** It is `packages/shared-constants/src/__tests__/mastery.test.js`, not beside `mastery.js`. A second mastery test, `apps/backend/src/modules/review/__tests__/mastery-seam.test.ts`, belongs to Epic 35 and is not this epic's.
15. **The reader store has no persistence today.** `apps/frontend/src/features/readers/stores/readingStore.ts` uses `zustand` with `devtools` (`:20-21`) and no `persist` middleware; the only persistence reference is a comment at `:144`. The coachmark dismissal (39-5) adds persistence to that store, guest-persisted slice included.

### Decisions

Recorded under the owner instruction of 2026-12-19: "if a decision needed, use the recommendation". Each decision names its owning doc.

- **Mode switch is state-based.** `rolling_preview` starts from the first `audio_spoken` mastered word; no new constant and no calendar date. Owning doc: story 39-1 (rules) and the Seam contracts above.
- **Save dimension is by track.** `digital_recognition` on `standard_hsk`, `audio_spoken` on `fast_casual`, `null` for a guest. Owning doc: story 39-3.
- **Design note approved by delegation.** Design approved by delegation (owner instruction, 2026-12-19); not previewed by the owner. Owning doc: the Design note section below.
- **AC7 is met by the token floor.** The AC's second branch ("the design gate's documented token padding") governs: `var(--size-touch)` 28px in both axes plus horizontal padding. The binding AC text is unchanged. Owning doc: story 39-5 and the Design note.
- **Pivot is a fixture.** `PivotSignal` bound to `false`; Epic 40 owns the threshold. Owning doc: story 39-1.
- **Recommendations are rule and score only.** Rank by share of tokens in `getStudiedSet`; exclude zero overlap; reason "Uses N words you have studied". Owning doc: story 39-6.
- **Save is a dedicated readers route, not a rating.** One-tap save is `POST /v1/readers/words/{wordId}/save` with no body. `saveDimension` is derived server-side from `track` (`standard_hsk` to `digital_recognition`, `fast_casual` to `audio_spoken`; no track is 400; guest is 401). The item id is `wordId` (`Word.id`), which the lookup response carries. The save never resets `audio_spoken` mastery columns and is not a rating. Reason: a save sent to `POST /v1/review/result` as rating `again` would zero `stabilityDays` on `audio_spoken` and un-master the word, so the pill would vanish on the next read. `POST /v1/review/result` is unchanged for the review screen. Owning doc: story 39-3 (fix pass) and story 39-5.

## Seam contracts

Owned by this epic. Each is named once, with its owning story and its consumer.

- `resolveReaderMode({ track, pivotReached, hasMasteredAudioSpoken })` returns `pinyin_assisted | rolling_preview | clean_hanzi` — pure function in the readers module — owner 39-1 — consumed by the passage service (39-2).
- `PivotSignal` injection token, bound to a fixture of `false` — owner 39-1 — Epic 40 replaces the binding.
- Passage payload: `mode` on `PassageResponseData` (`apps/backend/src/modules/readers/types/readers.ts`); `pillEligible: boolean` per token; sentence `pinyin` omitted from the payload when `mode` is `clean_hanzi` — owner 39-2 — consumed by `SentenceDisplay` and `ReadingView` (39-4).
- `GET /v1/readers/words/:glyph` returns `{ glyph, pinyin, toneNumbers, gloss, saveDimension, wordId }`; `wordId` (`Word.id`) is the save's item id, and `saveDimension` is derived server-side from `track` (`digital_recognition` on `standard_hsk`, `audio_spoken` on `fast_casual`, `null` for a guest). The route constant is added to `ROUTE_PATTERNS` in the same commit — owner 39-3 — consumed by the popover (39-5).
- `GET /v1/readers/recommendations` returns an array of at most three `{ passageId, reason }` — owner 39-6 — consumed by the Browse strip (39-7).
- Save write: `POST /v1/readers/words/:wordId/save` (`ROUTE_PATTERNS.readersWordSave`, `apps/backend/src/modules/readers/nest/readers-nest.controller.ts:374`), no body, `wordId` taken from the lookup response. The server derives `saveDimension` from `track`; the client sends neither a dimension nor a rating — owner 39-3 — consumed by the popover (39-5).
- Review row write: `ReviewRepository.enqueueWordItem` (`apps/backend/src/modules/review/repositories/ReviewRepository.ts:293`), added by this epic in the 39-3 fix pass. It creates an absent `SrsCardState` row and never updates an existing one; the save route is its only consumer.
- Client-persisted state: the coachmark dismissal in `readingStore` (persisted, guest-persisted slice); the dismissed `passageId` set in `localStorage` for the Browse strip — owners 39-5 and 39-7.

Reused, not owned:

- `isMastered`, `getStudiedSet`, `MASTERY_THRESHOLDS` — owned by Epic 35 — `packages/shared-constants/src/mastery.js`, barrel `packages/shared-constants/src/index.js:214`, types `packages/shared-constants/src/index.d.ts:229-248`, contract test `packages/shared-constants/src/__tests__/mastery.test.js`. This epic imports only; it declares no local mastered rule and owns no seam test (AC6).
- `POST /v1/review/result` and its rating semantics, including `skillDimension` — Epic 35 (Story 35-3). Unchanged by this epic; the reader save does not call it.
- `Word.isFoundationalAnchor` — `apps/backend/prisma/schema.prisma:534`.

## Stories

| #    | Story                                                                              | Status    | Commit |
| ---- | ---------------------------------------------------------------------------------- | --------- | ------ |
| 39-1 | [Pure mode resolver and pivot signal](story-39-1-mode-resolver.md)                 | completed | —      |
| 39-2 | [Passage payload: mode, pill eligibility, ordering](story-39-2-passage-payload.md) | completed | —      |
| 39-3 | [Word lookup and save dimension](story-39-3-word-lookup.md)                        | completed | —      |
| 39-4 | [Mode-driven rendering in the reader](story-39-4-mode-render.md)                   | completed | —      |
| 39-5 | [Popover reveal, save and coachmark](story-39-5-popover-save.md)                   | completed | —      |
| 39-6 | [Recommendations endpoint](story-39-6-recommendations-api.md)                      | completed | —      |
| 39-7 | [Browse recommendation strip](story-39-7-recommendations-strip.md)                 | completed | —      |

Sequence: 39-1 -> 39-2 -> 39-3 -> 39-4 -> 39-5. 39-6 runs after 39-1 and may run in parallel with 39-2 to 39-5. 39-7 runs after 39-6. One commit per story.

## Acceptance criteria

The criteria below are copied from the rough AC in the binding text. They are not reworded to make a close pass. Each stays unticked until delivered.

- [x] AC1. The render mode is derived server-side from `track` and state; a client cannot request `clean_hanzi` while its state says assisted, and cannot leak a pill onto an unmastered word. Verify: resolver tests over all branches (39-1), payload test (39-2).
- [x] AC2. No passage renders permanent Pinyin in any mode. Verify: DOM assertion across the three modes; no ruby or `rt` anywhere; `clean_hanzi` renders no Pinyin line outside tap-to-reveal; `pinyin_assisted` and `rolling_preview` keep the Pinyin-supported transcript (39-2, 39-4).
- [x] AC3. Tap reveals Pinyin, tone numbers, gloss and audio for any token, and saving adds to the review queue for the correct skill dimension. Verify: lookup contract test (39-3), popover and save test (39-5).
- [x] AC4. Rolling preview shows pills only on mastered words; removing a word's mastery removes its pill on the next read. Verify: payload test that flips mastery between two reads (39-2); DOM pill set equals the `pillEligible` set (39-4).
- [x] AC5. Recommendations render at most three, each with a reason, and dismissal is remembered. Verify: endpoint test (39-6), strip component test (39-7).
- [ ] AC6. Seam consumption: `isMastered` and `getStudiedSet` are imported from the shared exports; Epic 39 owns no contract test for the seam and declares no local mastered rule. Verify: a grep for a local mastered rule returns nothing; the seam test stays in Epic 35.
- [x] AC7. UI-FIX-05: single-character hanzi tokens carry generous horizontal tap padding. Verify: component test asserts the hit area is at least `var(--size-touch)` (28px) in both axes with horizontal padding from `var(--space-xs)` (39-5). The AC's second branch, "the design gate's documented token padding", governs; see Decisions.
- [ ] AC8. UI-FIX-04 (part: first-visit coachmark): the dismissible first-visit coachmark reads "Tap any character for Pinyin & audio"; the dismissed state persists. Verify: story assertion across a reload (39-5).

Unticked with a deferral reason:

- AC6 stays unticked. Its verify step is a grep (no local mastered rule; `isMastered` and `getStudiedSet` are imported only, and `readers` declares no mastered rule), and no committed test asserts that absence. It is ticked when the close truth-check records the grep.
- AC8 stays unticked. The coachmark test (`ReaderCoachmark.test.tsx`) rehydrates the persisted slice in the same page and does not reload the document, so the "across a reload" clause of the verify step is not met. Deferred to a browser reload check at close.

### Edge cases

- Guest: mode `pinyin_assisted`, no pills, lookup works with `saveDimension` `null`, Save disabled with a sign-in prompt, no recommendation strip. Coachmark dismissal persists in the guest-persisted slice.
- Empty passage: spine `Empty` in `ReadingView`.
- Error: passage error state; lookup failure shows the popover error state; save failure announces with `role="alert"`.
- Loading: popover skeleton while the lookup is pending; the reading surface shows its own loading state.
- Offline: lookup and save are unavailable and Save shows the offline state. No save queue in v1.
- `standard_hsk`: mode `clean_hanzi`, no pills, no Pinyin line, no pinyin toggle.

## Deferrals

- The pivot to `clean_hanzi` on threshold, and `PIVOT_MASTERED_SPOKEN_MIN` -> epic 40 (the pivot is its scope; 39 takes a fixture signal).
- IME drills and the pinned 0% Handwriting badge (the other half of UI-FIX-04) -> epic 40.
- Mastery seam contract and its test -> epic 35 (landed; consumed here).
- `TokenizedText` and `TokenPopover` in `@coji831/spine-react` -> spine scope question (satellite: spine); reader-local token and popover until spine exports them.
- Pill cap and pill content beyond token pinyin -> not v1 (no cap in v1; content flagged for human preview).
- S-09 bottom-sheet popover variant -> not v1.
- Offline save queue -> not v1.
- Dual-subtitle media -> not v1.
- Vector or embedding recommender -> not v1.

### Known gaps

- `findPassages` has no identity predicate. `apps/backend/src/modules/readers/nest/readers-nest.controller.ts:120-127` documents that `ReadersRepository.findPassages(hskLevel?)` selects every passage and filters by nothing beyond `hskLevel`. This epic does not change it; the recommendation scorer (39-6) reads the result as returned -> not v1 — owner to assign.
- Strip focus ring offset: the strip heading's focus ring reads `--width-focus` and `--focus-ring` (`apps/frontend/src/features/dashboard/components/RecommendationStrip.css`) and no spine `outline-offset` token exists, so `outline-offset` is the default `0` (the original design was 2px). Owner decision: accept `0`, or add a spine token. Owning doc: story 39-7.
- Save rating decision: moot. A save is not a rating (see Decisions), so the question of sending rating `again` on save does not apply. Owning doc: story 39-3.
- The retired pre-rescope G4 note pins superseded tables (`ReviewItem`, `QuizAttemptAnswer`, `Bookmark`, `ReadingSession`); it is recorded superseded, and the read path stays cached (`docs/business/research/feature-validation-2026.md:90,96`).

## Verification (at close)

| Gate        | Command                                        | Result                                         |
| ----------- | ---------------------------------------------- | ---------------------------------------------- |
| Tier 2      | `quality-gates` 6-20                           | pending close                                  |
| Mode matrix | three-mode DOM and no-permanent-ruby assertion | pending close (verification artifact at close) |

## Design note (UI epics only)

Design approved by delegation (owner instruction, 2026-12-19); not previewed by the owner.

**Archetypes.** The reading surface is `detail` (Focus), route `/learn/readers/:passageId`. The recommendation strip is `overview`, route `/` (the Browse dashboard). The popover is a glance-tier layer, not a page region. Measures: `docs/guides/design/page-archetypes.md`.

**Component set and states.**

| Surface           | Component                                        | Source                                                                                                                                                                                | States                                                                                                     |
| ----------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Reading (detail)  | `ReadingView`                                    | reader-local; `Empty` from `@coji831/spine-react` for an empty passage                                                                                                                | default, loading, empty, error                                                                             |
| Reading           | Hanzi token                                      | reader-local (spine gap)                                                                                                                                                              | default, hover, focus-visible, active                                                                      |
| Reading           | Rolling pill                                     | reader-local, inline, sharp radius (`--radius-sm`: 0), not spine `Badge`                                                                                                              | default, hover, focus-visible                                                                              |
| Reading           | Pinyin transcript line                           | reader-local                                                                                                                                                                          | default                                                                                                    |
| Reading           | Pinyin toggle                                    | spine `Switch`; session-local, not persisted; label "Show pinyin", default on; hidden in `clean_hanzi`                                                                                | default, focus-visible, active, disabled                                                                   |
| Popover           | `WordPopover`                                    | reader-local; extends the existing `apps/frontend/src/features/readers/components/WordPopover.tsx`; composes spine `Button`, `Skeleton`, `Icon`, `TextLink`                           | default, hover, focus-visible, active, disabled, loading, empty, error, saving, saved, save-error, offline |
| Popover           | TTS replay                                       | spine `Button` ghost + `Icon`                                                                                                                                                         | default, hover, focus-visible, active, disabled                                                            |
| Popover           | Save                                             | spine `Button` primary; success `role="status"`, failure `role="alert"`                                                                                                               | default, hover, focus-visible, active, disabled, saving, saved, save-error                                 |
| Popover           | Guest sign-in prompt                             | spine `TextLink`                                                                                                                                                                      | default, hover, focus-visible                                                                              |
| Reading           | Coachmark "Tap any character for Pinyin & audio" | reader-local; not `Tooltip`, not `Alert`; dismiss control labelled "Dismiss tip"; persisted (premise 15)                                                                              | default, focus-visible, dismissed                                                                          |
| Browse (overview) | Recommendation strip                             | `DashboardWelcome.tsx` (phase 1) and `DashboardSections.tsx` (phase 2+), selected by `DashboardPage`; spine `Card`, `Badge` (HSK level), `TextLink`; dismiss composed by the consumer | default, loading, empty (section hidden), error (section hidden), dismissed                                |

**Mode matrix.**

| Element                           | `pinyin_assisted`        | `rolling_preview`             | `clean_hanzi`                      |
| --------------------------------- | ------------------------ | ----------------------------- | ---------------------------------- |
| Tappable hanzi tokens             | yes                      | yes                           | yes                                |
| Pinyin transcript line and toggle | yes                      | yes                           | no                                 |
| Rolling pills                     | no                       | only on `pillEligible` tokens | no                                 |
| Ruby or `rt`                      | never                    | never                         | never                              |
| Popover Pinyin                    | yes                      | yes                           | yes                                |
| Save, signed-in user              | enabled                  | enabled                       | enabled (mode never disables Save) |
| Save, guest                       | disabled, sign-in prompt | disabled, sign-in prompt      | disabled, sign-in prompt           |

**Spine scope questions** (one line each, default taken):

- `TokenizedText` and `TokenPopover`: default reader-local; file a spine request.
- Inline annotation primitive: default reader-local pill.
- Persistent dismissible tip: default reader-local coachmark.
- `Card` actions slot: default consumer-composed dismiss; the engineer verifies `spine://components/Card` before 39-7.

**Acceptance hooks** (each becomes a test or a DOM assertion):

- No ruby or `rt` in any mode.
- `clean_hanzi` has no transcript, no toggle and no pill in the DOM.
- In `rolling_preview`, the pill set equals the `pillEligible` set.
- The toggle has role `switch`, name "Show pinyin", default on.
- Save announces success with `role="status"` and failure with `role="alert"`.
- Hit area is at least `var(--size-touch)` with horizontal padding.
- Keyboard Tab reaches each token; punctuation is not focusable; focus shows `--focus-ring`; a forced-colors block is present.
- Popover: focus moves in on open, Escape closes, focus returns to the token.
- Tone numbers are not clipped at 375px.
- No text opacity below 1.
- The coachmark dismissal persists across a reload.
- The strip shows at most three cards, each with a reason line; the dismiss control is labelled with the passage title; focus moves on dismiss.
- No strip on the reader route and none for guests.
- `npm run design-audit:foundation` is clean: no page `max-width`, no page grid.

**Open defaults taken** (each recorded; each is a design choice, not a spec gap):

- Pill content: token pinyin (flagged for human preview).
- `standard_hsk` shows no pills.
- Guest: mode `pinyin_assisted`, no pills, Save disabled.
- Pinyin toggle: session-local, default on.
- Coachmark dismissal: `localStorage` via `readingStore`.
- Recommendation dismissal: `localStorage` keyed by `passageId`.
- Save body: none; the save is `POST /v1/readers/words/{wordId}/save` (39-3 fix pass).
- S-09 bottom sheet: not v1.
- Pill cap: none in v1.
- Offline save queue: not v1.
