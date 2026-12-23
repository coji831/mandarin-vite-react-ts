---
purpose: Global Simplified↔Traditional character toggle for Phase 4 learners
status: superseded
last-verified: 2026-12-23
---

# Epic 49: Traditional Character Toggle

> **Superseded (2026-12-23).** The epic is scheduled; the current plan is the
> [Epic 49 pack](../../epics/epic-49/README.md). The text below is kept as the original record and is not
> the plan of record.

_(Renumbered 2026-08-17 from 41 → 49 and re-titled 2026-12-16; the deferred plan entry is
[`docs/planning/epics/epic-49.md`](../../planning/epics/epic-49.md) in the 27–49 plan.)_

## Epic Summary

**Goal:** Provide a global toggle that switches the app's character display between Simplified and Traditional Chinese, enabling Phase 4 learners to visually contrast character forms and read traditional texts.

**Key Points:**

- Global toggle switch in the navigation bar (简体/繁體 dropdown)
- Applies to ALL character display: Learn tabs, Character Detail Hub, Graded Readers, Grammar examples, Chengyu
- Does NOT change: UI text (buttons, labels stay English), Pinyin display, user settings
- Each character in the Character Detail Hub shows its traditional form alongside simplified when toggled
- Learners can visually compare transformations (e.g., 门 → 門, 学 → 學, 爱 → 愛)
- Requires Simplified Chinese foundation — gated to Phase 4+
- Static character mapping data (Simplified → Traditional lookup table)
- No backend API dependencies

**Status:** Superseded — see the [Epic 49 pack](../../epics/epic-49/README.md)

**Last Update:** 2026-12-23

> **2026 audit amendment (PO × Designer):** this epic was written before BM-1's L1/L2 decisions. On
> pickup, **re-derive** two things against the current model: (1) the "gated to Phase 4+" wall becomes a
> soft readiness signal (L2/L6 — no hard walls), and (2) the backend-persisted preference is reconciled
> with "persistence = the only lock". The toggle control also moves **out of the global navigation bar
> into a `settings`-archetype surface** (a global nav toggle is a third chrome element that Focus-First
> does not want). See [`docs/planning/epics-25-49.md`](../../planning/epics-25-49.md) §2026 Audit
> Amendments (A41) and the deferred plan entry [`docs/planning/epics/epic-49.md`](../../planning/epics/epic-49.md).

## Background

Traditional Chinese characters retain the original character structures that often reveal the semantic and phonetic components more clearly. For advanced learners, understanding traditional forms deepens character comprehension and enables reading of historical texts, Taiwanese/Hong Kong media, and classical Chinese literature.

This epic is the first feature in **Phase 4: Advanced Fluidity** — it unlocks after all Phase 1-3 content is complete.

## User Stories

This epic consists of the following user stories:

1. **Story 41.1: Character Mapping Data**
   - As a developer, I want to create a Simplified → Traditional character mapping dataset, so that the toggle can convert characters across the app.

2. **Story 41.2: Toggle UI & Global State**
   - As a learner, I want to toggle between Simplified and Traditional characters from the navigation bar, so that I can see both forms and learn to recognize traditional text.

## Story Breakdown Logic

This epic is divided into stories based on a data-first approach:

- **Story 41.1** creates the character mapping dataset (likely an open-source mapping table)
- **Story 41.2** implements the global toggle UI and state management

Story 41.1 must be completed first since the UI depends on the mapping data to function.

## Acceptance Criteria

<!-- Leave empty -->

## Architecture Decisions

<!-- Leave empty -->

## Implementation Plan

<!-- Leave empty -->

## Risks & mitigations

- Character mapping must handle edge cases (1-to-many mappings, same-in-both-forms characters)
- Toggle state should persist across sessions (user preference stored in backend API)
- Some characters have multiple traditional forms (e.g., 面 → 面/麵) — use standard mapping table
