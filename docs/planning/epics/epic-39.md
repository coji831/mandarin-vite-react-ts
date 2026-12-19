---
purpose: "Reader with progressive reveal — today's tap-to-lookup reader plus the three render modes and no permanent ruby text. Carries MVP-10 and absorbs epic 32."
status: ratified
last-verified: 2026-12-16
type: planning
epic-status: completed
dependencies: [27, 28, 35, 38]
---

# Epic 39 — Reader with Progressive Reveal _(Sprint 3-5, Core Loop)_

**Goal:** reading that does not train the eye away from characters. The reader exists and its word
popover already works; this epic makes the _render mode_ a server decision from the learner's state, and
folds the retired Epic 32's suggestion surface into it.

**Carries:** MVP-10. **Absorbs:** the pre-rescope epic 32 (suggestions) — one recommendation surface on the
reader, not a separate engine. _(Corrected 2026-12-16: this is the retired pre-rescope 32, not the new
Epic 32 — ActivityEvent Substrate.)_ _(Host corrected 2026-12-16 per A32: the recommendation cards
render on the Browse (dashboard) surface only — the in-review host is removed, and no card strip renders
inside the reader's Focus session; the amendment wins where it conflicts with this line.
`epics-25-49.md:176`.)_

**Boundary — IN:**

- **Mastery seam contract — consumed from Epic 35 (moved from Epic 39 to Epic 35, recorded 2026-12-16,
  to satisfy closure clause 3: Epic 39 closes after Epic 35 — S-11):** Epic 39 imports `isMastered` and
  `getStudiedSet` from `packages/shared-constants` — the single mastery predicate and studied-set query,
  owned by Epic 35 as its first story. **`isMastered` predicate (locked 2026-12-15):** `audio_spoken`
  mastered means stability ≥ 21 days and ≥ 3 successful productions across ≥ 2 sessions. No epic
  redeclares a local mastered rule.
- **Three render modes, computed server-side:** `pinyin_assisted` (early Fast Casual), `rolling_preview`
  (Week-4 equivalent, inline pills only on mastered words), `clean_hanzi` (default for Standard HSK and
  after the pivot). _(Closure note, recorded 2026-12-16, clauses 1 and 5: the resolver takes the pivot
  signal as an input and Epic 39 closes on a fixture signal; `PIVOT_MASTERED_SPOKEN_MIN` and the pivot
  state check are Epic 40's — 39 neither computes nor imports the threshold.)_
- **Zero permanent ruby text** anywhere: Pinyin appears only in a popover or a per-token reveal.
  _(Scoped 2026-12-16 to the research rule: the Months 1–3 Fast Casual reader (`pinyin_assisted`) serves
  a Pinyin-supported transcript with a user toggle (MVP-10; Stage 3 Design System §2.2/§4.4; audit
  heuristic #1 — Pinyin appears only on S-08/S-09); the zero-permanent-ruby rule binds `clean_hanzi` —
  Month-4 pivot and Standard HSK reading, S-05/S-10 (CR-05 §4.2). No mode ever attaches ruby above
  hànzi.)_
- **Tap-to-reveal** with TTS, tone numbers and gloss in the existing `WordPopover`, plus one-tap save into
  the active review queue. **UI-FIX-05 (recorded 2026-12-16):** single-character hànzi tokens carry
  generous horizontal tap padding (definition source: Stage 3 usability audit, hub archive
  `_archive/pinyinpal-vision/research/Stage 3 UX_UI Design_ Usability Testing & Heuristic Audit Report (v1 MVP).docx`).
- **First-visit coachmark (UI-FIX-04 (part: first-visit coachmark), recorded 2026-12-16 — part of the
  same UI-FIX-04 from the Stage 3 usability audit as Epic 40's pinned 0% Handwriting badge):** a
  dismissible first-visit coachmark reads "Tap any character for Pinyin & audio" — dismissed state is
  remembered.
- **Rolling preview eligibility is a state query, not a date:** a pill appears only where
  `audio_spoken` is mastered (`isMastered`), with `is_foundational_anchor` characters prioritised.
- **Absorbed recommendations:** up to three next-reading suggestions drawn from studied words
  (`getStudiedSet`), dismissible with a stated reason. Rule and score only — no LLM ranking.

**Boundary — NON-GOALS (OUT):** the pivot itself and IME drills (40); dual-subtitle media (pack Deferred);
generation of new passages (existing behaviour, unchanged); a vector/embedding recommender.

**Rough AC (8):**

1. The render mode is derived server-side from `track` and state; a client cannot request `clean_hanzi`
   while its state says assisted, and cannot leak a pill onto an unmastered word.
2. No passage renders permanent Pinyin in any mode (a DOM assertion across the three modes).
   _(Scoped 2026-12-16 as the bullet above: the DOM assertion is — no ruby/pinyin is attached above a
   hànzi token in any mode, and `clean_hanzi` renders no Pinyin line outside tap-to-reveal;
   `pinyin_assisted`/`rolling_preview` keep their Pinyin-supported transcript (MVP-10; Stage 3 audit
   #1).)_
3. Tap reveals Pinyin, tone numbers, gloss and audio for any token, and saving adds to the review queue
   for the correct skill dimension.
4. Rolling preview shows pills only on mastered words; removing a word's mastery removes its pill on the
   next read.
5. Recommendations render at most three, each with a reason, and dismissal is remembered.
6. Seam consumption (contract owned by Epic 35, recorded 2026-12-16): `isMastered` and `getStudiedSet`
   are imported from the shared exports in `packages/shared-constants` owned by Epic 35 (the locked
   predicate — stability ≥ 21 days, ≥ 3 successful productions across ≥ 2 sessions on `audio_spoken` —
   and its contract test live there); Epic 39 owns no contract test for the seam and declares no local
   mastered rule.
7. **UI-FIX-05:** single-character hànzi tokens carry generous horizontal tap padding (component test
   asserts the hit area ≥ 44 px in both directions, or the design gate's documented token padding).
8. **UI-FIX-04 (part: first-visit coachmark):** the dismissible first-visit coachmark reads "Tap any
   character for Pinyin & audio"; dismissed state persists (story assertion).

**UI scope:** `UI: detail archetype for the reading surface (existing) + the popover; the suggestion strip
reuses the existing card surface.` Needs spine's `TokenizedText` and `TokenPopover`; Mandarin keeps the
reading semantics behind them.
_(Premise corrected 2026-12-15, re-measured 2026-12-16: neither `TokenizedText` nor `TokenPopover` is
exported by `@coji831/spine-react` 0.10.0 or in `.github/component-registry.json` — spine is imported
directly since the barrel stopped re-exporting it, so the package's export list is the criterion; resolve
the token/popover surface against the spine registry / design gate at BR time. Scope unchanged.)_

**Dependencies:** needs 27 (dimensions), 28 (content), 35 (Standard HSK loop) and 38 (the assisted mode is the Fast Casual reader). **Blocks:** the epics whose dependency lines declare this epic — 40 (which changes the mode at the threshold), 41 (its `Dependencies` line lists 39) and 49 (deferred; its reader, recorded 2026-12-16); 47 follows transitively via 40 and 41 (its `Dependencies` line lists 40 and 41); 48 is the release gate. _(Blocks updated 2026-12-16: 42 removed — its dependency line drops 39, since the studied set is Epic 35's and Epic 42 consumes no 39 artefact (clause 2); 47 marked transitive from 2026-12-15; the mastery seam contract moved to Epic 35 — 39 consumes it, recorded 2026-12-16.)_

**Close criteria:** story docs + impls; Tier 1 + Tier 2; verification artifact with the three-mode matrix
and the no-permanent-ruby assertion.

## Amendments in force (BR)

- **A32 — split hosts by mode** (`epics-25-49.md#2026-audit-amendments-po--designer-2026-10-26`):
  recommendation cards are Browse (dashboard) only; the in-review host is removed (it violates the
  one-task/one-CTA Focus law). Keep dismiss + why. Applied at BR time; the amendment wins where it
  conflicts with the body.

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

Research refs are the hub-archive pack, `_archive/pinyinpal-vision/research/`.

- **Pinyin in Months 1–3?** → Yes: a Pinyin-supported transcript with a user toggle; inline character
  pills appear only on `audio_spoken == mastered` words. Zero permanent ruby binds Month-4/Standard
  reading. (Stage 3 Design System §2.2, §4.4; Stage 3 audit heuristic #1; MVP-10.)
- **Render-mode values?** → The research contract returns `render_mode` in (`pinyin_assisted`,
  `week4_preview`, `clean_hanzi_pivot`) with `month4_pivot_unlocked`; map the epic's
  `rolling_preview`/`clean_hanzi` onto these in the BR design spec. (Stage 4 API Contracts §4,
  `GET /v1/study/reader/passage`.)
- **When is `clean_hanzi` the server default?** → On `standard_hsk`, or when `month4_pivot_unlocked` is
  true; the same two conditions drop permanent ruby from the passage response. (Stage 4 API Contracts §4.)
- **What makes a word pill-eligible?** → `audio_spoken_status == 'mastered'` only, post-Week 4,
  `is_foundational_anchor` items (人 口 大 山) ranked first; the tree column is
  `Word.isFoundationalAnchor` (`apps/backend/prisma/schema.prisma:494`). (Stage 4 Unified Schema,
  "Week-4 Rolling Character Preview Eligibility".)
- **What does tap-reveal show?** → Pinyin, tone numbers, English gloss, TTS replay and one-tap Save to
  SRS; bottom sheet on S-09, compact floating popover on S-10 (Stage 3 Design System §2.2, §4.4; audit
  #2: tone numbers never clip). The tree's `WordPopover` shows glyph/pinyin/meaning and "View Details"
  to the hub only (`apps/frontend/src/features/readers/components/WordPopover.tsx`) — extend it; the
  S-09 bottom-sheet variant is a BR decision.
- **UI-FIX-04 coachmark?** → S-10 first visit, dismissible, copy "Tap any character for Pinyin & audio";
  the pinned 0% Handwriting header badge is Epic 40's half of the same fix. (Stage 3 audit UI-FIX-04,
  §3.2; Stage 4–5 addendum: UI-FIX-04 → MVP-12 / S-10.)
- **UI-FIX-05 target size?** → Research says "generous horizontal tap padding" with no number; the repo
  floor is `--size-touch: 28px` (WCAG 2.2 SC 2.5.8 maps 24px → 28px), 44px is AAA 2.5.5, not a repo
  gate (`docs/guides/design/uiux-fundamentals.md:120`). AC7 resolves to the token floor plus horizontal
  padding, verified on narrow mobile.
- **Where do the absorbed recommendation cards render?** → Browse (dashboard) only; the in-review host
  is removed; keep dismiss + why (`docs/planning/epics-25-49.md:176-177`, A32).
- **What feeds the recommendation score?** → Studied words via Epic 35's `getStudiedSet`, rule/score
  only (body). The older G4 note pins pre-epic-32 tables (`ReviewItem`, `QuizAttemptAnswer`,
  `Bookmark`/`ReadingSession`) and G10 a cached weak-item read path
  (`docs/business/research/feature-validation-2026.md:90,96`) — G4 predates the 27 rebuild; record it
  superseded and keep the read path cached. Old-32 weights exist only in pre-rescope git history
  (`f80f4b1e^:docs/planning/epics/epic-32.md`).
- **Which routes/module?** → Today's reader routes are `/v1/readers/passages…`
  (`packages/shared-constants/src/index.js:47-54`; `apps/frontend/src/features/readers/docs/design.md`),
  detail archetype at `/learn/readers/:passageId`; the research's `/v1/study/reader/*` names are
  contract text — add mode/lookup/typing to the existing readers module, not a second surface.
- **Spine token/popover?** → Not exported: `@coji831/spine-react` 0.10.0 exports no `TokenizedText` or
  `TokenPopover`; it exports `Badge`, `Tooltip`, `Progress`, `Empty`
  (`apps/frontend/node_modules/@coji831/spine-react/dist/index.d.ts`). The reader keeps its own
  token/popover behind the existing `WordPopover`.
- **Mastery seam in the tree?** → Not yet: `packages/shared-constants/src/index.d.ts` has no
  `isMastered`/`getStudiedSet`; Epic 35 lands them as its first story
  (`docs/planning/epics/epic-35.md:32-35`). Epic 39 imports them, owns no local rule and no seam test.

Owner-only decisions:

- **When does the mode switch from `pinyin_assisted` to `rolling_preview`?** Research gives only "from
  Week 4" (a time reference) and the owner's rule keeps calendar dates out of the scheduler.
  Recommended default: state-based — `rolling_preview` from the first `audio_spoken` mastered word (the
  `isMastered` predicate's 21-day stability already puts the first mastered word about three weeks in);
  no new constant.
- **Which skill dimension does a reader save write?** Not determinable from research/docs — the lookup
  can "optionally initialise UserItemState" but names no dimension (Stage 4 API Contracts §4).
  Recommended default: by track — `digital_recognition` on `standard_hsk`, `audio_spoken` on
  `fast_casual`.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
