---
purpose: "Relabel the character corpus against the 2025 per-level counts and populate the three study tags from stated derivations"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 27.7: Character Rebase and the Three Seed Tags

**Last Updated:** December 15, 2026

## Description

**As the** product,
**I want** the character corpus labelled with the 2025 per-level counts and the three study tags populated from
a stated derivation,
**So that** the handwriting subset, the casual-spoken ordering and the foundational anchors are data rather
than prose.

## Business Value

Three separate claims currently live only in documents:

- **The character ceiling is 3,088.** The corpus holds a 2021-derived level label per character, and nothing
  reconciles the labels with the syllabus's cumulative recognition counts (246 / 371 / 655 / 1,096 / 1,527 /
  1,940 / 3,088).
- **A learner writes a hundred characters before anything else.** The syllabus publishes a _characters
  (writing)_ column beside the recognition column: 0 at L1, 100 at L2, 1,200 across all bands. The 100 is
  therefore a real, derived list — not a product guess — but the repo has no flag for it and no stroke
  reference to point at.
- **"Casual spoken" and "foundational" are ordering hints.** Both are derivable from data already in the repo
  (`frequencyRank`), and both are consumed by composers that would otherwise hardcode a list.

This story turns all three into columns. The alternates — a JSON blob, a hand-maintained list in a service —
would be unindexable or unversioned, and the composers in 35 and 38 filter on all three.

**The stroke reference is the hard part.** Stroke vectors are not in the repo: `CharacterStroke` fetches them
from `hanzi-writer-data` on jsDelivr at runtime, and the package is not installed. `unihan-strokes.json` holds
glyph → stroke count only. A "valid stroke-vector reference" therefore means _the glyph resolves in the stroke
data source_, and the seed must validate that claim without a network call — or the AC must say it does not.

## Acceptance Criteria

- [ ] Character level labels reconcile with the 2025 syllabus: cumulative counts per level are
      246 / 371 / 655 / 1,096 / 1,527 / 1,940 / 3,088 over the labelled corpus, and the reconciliation is
      recorded (labelled vs. ceiling, with the derived-unique legacy set explicitly re-labelled or retired).
      _Verify: a query-based count per level in the implementation doc; the numbers reproduce._
      **Scope moved to Epic 36 (recorded 2026-12-15):** not delivered by Epic 27 — the syllabus
      transcription + relabel is Epic 36's; the 117-character content gap → **Epic 28 → EXP-01**.
      Epic 27 stays closed/completed; history kept.
- [x] `Character.isHskHandwritingSubset Boolean @default(false)` exists and is indexed. _Verify: the migration._
- [ ] Exactly **100** L1–2 characters carry the flag, zero characters outside the curated list carry it, and
      every flagged glyph resolves in the stroke data source. _Verify: a seed-time assertion on the count and
      the reference; a test that fails on a 99th/101st row and on a dangling glyph._
      **Scope moved to Epic 36 (recorded 2026-12-15):** the stroke resolution needs a network-capable
      check (`hanzi-writer-data` CDN at runtime); not delivered here.
- [ ] The full 1,200-entry writing list is recorded as the source of the curated 100, and its L3–9 remainder is
      deferred to epic 36. _Verify: the data file's provenance note and the deferral row in the epic BR._
      **Partially delivered / scope-moved (recorded 2026-12-15):** the 100-flag set is derived (L1–2 by
      `frequencyRank`) and labelled derived; the full 1,200-entry writing list was NOT transcribed (the
      syllabus is image-only), so this AC is unticked — the source-list transcription moves to **Epic 36**
      (content gap → **Epic 28 → EXP-01**).
- [x] `Word.casualSpokenRank Int?` is populated for exactly the **Top 200** words by `frequencyRank`, is
      monotonic with `frequencyRank`, and is documented **in the same commit** as derived from `frequencyRank`
      — not measured spoken frequency. _Verify: the generator's comment; the seed-pipeline guide row; a test on
      the 200 bound and monotonicity._
- [x] `Word.isFoundationalAnchor Boolean @default(false)` is populated from one stated rule, and the resulting
      count is recorded. _Verify: the rule in the generator; the count in the implementation doc._
- [x] Data files, manifest entries (count + SHA-256) and the seed-pipeline guide's table move in the same
      commit. _Verify: the seed suite's manifest case._
- [x] No user-visible surface changes. _Verify: `check:page-inventory` unchanged; no `.tsx` in the diff._

## Business Rules

1. **The 100 is the syllabus's writing list, not a guess.** If only the count can be confirmed, the flag is
   labelled **derived** in both the data file and the guide, and AC4 is amended rather than fudged.
2. **Tags are columns, not metadata.** A filter the composers use must be indexable.
3. **A derivation is stated where the data is made**, not only in a planning doc.
4. **A label is never silently re-pointed.** Re-labelling a character to the 2025 bands is recorded per file,
   with the legacy set named.
5. **No content above HSK 2 is added.** This story relabels and tags what exists.

## As-built outcome (2026-12-13)

- **Tags: implemented, derived, and labelled as derived.** `isHskHandwritingSubset` flags exactly 100
  HSK 1–2 characters chosen by `frequencyRank`; `casualSpokenRank` ranks the top 200 by `frequencyRank`;
  `isFoundationalAnchor` marks the first 100 of that ordering. Both data files carry a `derivedFrom` string,
  and the seed validates the sets before writing.
- **Character labels: measured, not relabelled.**
- **Two boxes stay open, deliberately.** (1) _Labels reconcile with the 2025 per-level counts_ — impossible
  without the syllabus character list; measured at 2,971 labelled vs 3,088 and carried to epic 36/28.
  (3) _Every flagged glyph resolves in the stroke data source_ — no offline stroke-vector source exists in the
  repo (`hanzi-writer-data` is fetched from a CDN at runtime), so that reference check needs a network call the
  seed does not make.
  The corpus holds **2,971** labels (L1 300 · L2 299 · L3 300 ·
  L4 301 · L5 300 · L6 300 · L7 1,171) against the 2025 ceiling of **3,088** — a **117-character gap**. The
  syllabus list needed to relabel is image-only and was not transcribed, so relabelling carries forward to
  **epic 36** (writing surface) with content completion in **epic 28**. Recorded rather than faked.

## Related Issues

- **Epic 27: Lexical & Mastery Spine** _(link to [`README.md`](README.md))_ (Parent)
- **Story 27.5: HSK Counts and the Syllabus Flag** _(link to [`story-27-5-hsk-counts-and-syllabus-flag.md`](story-27-5-hsk-counts-and-syllabus-flag.md))_ (Predecessor — the count set)
- **Story 27.6: Word–HSK Junction: Multi-Level Tags Survive** _(link to [`story-27-6-word-hsk-junction-multilevel.md`](story-27-6-word-hsk-junction-multilevel.md))_ (Predecessor — same seed batch and manifest)
- **Epic 36** (Successor — the writing surface, and the 1,100 writing characters above L2)
- **Epic 28** (Successor — content above HSK 2, including the character corpus completion)
- **Epic 35 / Epic 38** (Consumers — the composers filter on the three tags)

## Implementation Status

- **Status**: Completed _(corrected 2026-12-15 from body `Planned` to match front-matter/README; scope-moved AC1/AC3/AC4 recorded above)_
- **PR**: #69
- **Merge Date**: 2026-12-14
- **Key Commit**: 44431197 — feat(story-27-7): seed the three study tags from stated derivations
