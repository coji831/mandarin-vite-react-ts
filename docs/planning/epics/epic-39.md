---
purpose: "Reader with progressive reveal — today's tap-to-lookup reader plus the three render modes and no permanent ruby text. Carries MVP-10 and absorbs epic 32."
status: ratified
last-verified: 2026-12-16
type: planning
---

# Epic 39 — Reader with Progressive Reveal _(Sprint 3-5, Core Loop)_

**Goal:** reading that does not train the eye away from characters. The reader exists and its word
popover already works; this epic makes the _render mode_ a server decision from the learner's state, and
folds the retired Epic 32's suggestion surface into it.

**Carries:** MVP-10. **Absorbs:** the pre-rescope epic 32 (suggestions) — one recommendation surface on the
reader, not a separate engine. _(Corrected 2026-12-16: this is the retired pre-rescope 32, not the new
Epic 32 — ActivityEvent Substrate.)_

**Boundary — IN:**

- **Mastery seam contract — consumed from Epic 35 (moved from Epic 39 to Epic 35, recorded 2026-12-16,
  to satisfy closure clause 3: Epic 39 closes after Epic 35 — S-11):** Epic 39 imports `isMastered` and
  `getStudiedSet` from `packages/shared-constants` — the single mastery predicate and studied-set query,
  owned by Epic 35 as its first story. **`isMastered` predicate (locked 2026-12-15):** `audio_spoken`
  mastered means stability ≥ 21 days and ≥ 3 successful productions across ≥ 2 sessions. No epic
  redeclares a local mastered rule.
- **Three render modes, computed server-side:** `pinyin_assisted` (early Fast Casual), `rolling_preview`
  (Week-4 equivalent, inline pills only on mastered words), `clean_hanzi` (default for Standard HSK and
  after the pivot).
- **Zero permanent ruby text** anywhere: Pinyin appears only in a popover or a per-token reveal.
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

**Dependencies:** needs 27 (dimensions), 28 (content), 35 (Standard HSK loop) and 38 (the assisted mode is the Fast Casual reader). **Blocks:** the epics whose dependency lines declare this epic — 40 (which changes the mode at the threshold), 41 and 42 (its `Dependencies` line lists 39); 47 follows transitively via 40/41 (its `Dependencies` line lists 40 and 41); 48 is the release gate. _(Blocks updated 2026-12-16: 42 added with its dependency line; 47 marked transitive from 2026-12-15; the mastery seam contract moved to Epic 35 — 39 consumes it, recorded 2026-12-16.)_

**Close criteria:** story docs + impls; Tier 1 + Tier 2; verification artifact with the three-mode matrix
and the no-permanent-ruby assertion.

## Amendments in force (BR)

- **A32 — split hosts by mode** (`epics-25-49.md#2026-audit-amendments-po--designer-2026-10-26`):
  recommendation cards are Browse (dashboard) only; the in-review host is removed (it violates the
  one-task/one-CTA Focus law). Keep dismiss + why. Applied at BR time; the amendment wins where it
  conflicts with the body.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
