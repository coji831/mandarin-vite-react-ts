---
purpose: "Story 28.6 — define how the Top 200 address spoken audio, without asserting a column that does not exist"
status: planned
last-verified: 2026-12-14
type: story
---

# Story 28.6: Audio Metadata for the Top 200

**Last Updated:** December 14, 2026

## Description

**As the** owner deciding how spoken audio is addressed,
**I want** the Top 200's audio reference settled as a resolved reference and asserted, not assumed,
**So that** no acceptance criterion asserts a field that does not exist.

## Business Value

The epic requires "native-speed and learner-speed audio metadata (`audio_asset_uri` presence asserted,
not assumed)". Measured on 2026-12-14, **`audioAssetUri` appears nowhere** in the schema, the seed files
or the backend source — the epic text is its only occurrence in the repository. There is therefore no
stored field to assert: an AC written against `audio_asset_uri` would either be untestable or would
invent the column it claims to verify.

Audio itself is not missing: the platform delivers speech through a unified capability (the backend
`audio` module, surfaced as the `ttsAudio` route) and resolves per-sentence audio for readers. The
question the epic's wording raised was narrower than it looked — whether the Top 200 should carry a
**stored** asset reference or whether "has audio" should be a **resolved** property of the existing
capability. **D4 (owner, 2026-12-14) answered it: resolved reference, no column** — and the resolution
must be asserted in the artifact, not assumed.

This story exists to record that mechanism and then assert it: audio for a ranked word is produced by the
existing capability, "has audio" is a resolved property, the resolution is asserted in the verification
artifact rather than assumed, and no column or two-speed asset pipeline is invented to make the claim
look stored.

## Acceptance Criteria

- [ ] The audio half of epic AC3 is implemented as a **resolved reference**: each of the 200
      `casualSpokenRank` words resolves to an audio reference through the existing TTS capability. The
      route is copied verbatim from the route table — key `ttsAudio`, path `/v1/tts`
      (`packages/shared-constants/src/index.js:9`) — and no `audioAssetUri` / `audio_asset_uri` column is
      added or asserted. _Verify: the D4 entry in [`README.md`](README.md) records the decision (owner,
      2026-12-14); the schema diff for this story is empty._
- [ ] The resolution is **asserted in the verification artifact**, not assumed: the artifact records the
      assertion mechanism, its output and the number of the 200 words it covered. _Verify: the artifact's
      audio section names the mechanism and prints a resolution result per ranked word, or names the
      failures._
- [ ] **If the concrete assertion mechanism is genuinely unknown at implementation time**, the story
      records it in Business Rules as an implementation question for the architect — it does not invent a
      pipeline, a storage layer or a new field to make the assertion possible. _Verify: either the
      artifact's mechanism is cited from existing code, or the open question is written down with the
      architect as its owner._
- [ ] A word whose audio does not resolve makes a check fail or report, and a report-only verdict names
      its promotion story. _Verify: the check's verdict line and the artifact's record of a deliberately
      unresolved word._
- [ ] The epic's `audio_asset_uri` spelling is recorded as **withdrawn**, not renamed: it appears nowhere
      in `apps/`, `content/` or `packages/` — no schema column, no seed key, no code reference — so no
      stored field was renamed away. The surviving occurrences are in the docs that discuss the
      withdrawal, this decision's own record included, and the assertion deliberately leaves `docs/` out
      of scope. _Verify: a grep for `audio_asset_uri` and `audioAssetUri` over `apps/`, `content/` and
      `packages/` returns no match; `docs/` is excluded because it carries this decision's record._

## Business Rules

1. **No column.** D4 forbids `audioAssetUri` / `audio_asset_uri`; a migration is the most expensive way
   to answer a question, and this one is answered.
2. **Resolved, then asserted.** "Has audio" is a resolution through the existing capability; the
   artifact carries the evidence, so the claim is not another assumption.
3. **Two speeds are a product claim, not a data claim.** Native-speed and learner-speed assets are a
   pipeline this epic does not build; the pre-generated asset set is `deferred` to **Epic 38 — Fast
   Casual Loop (recorded 2026-12-14)** (see the epic README's deferral table).
4. **Unknown mechanism → an implementation question, not an invented pipeline.** If the assertion
   cannot be built from existing code, the story says so and names the architect as its owner; it does
   not add a field, a table or a storage story to make the question disappear.
5. **Rename hygiene.** Where `audio_asset_uri` was quoted from the epic, the doc change that removes it
   removes it everywhere in the same commit.
6. **D4 is settled and not re-openable** (owner, 2026-12-14): a stored reference is out of scope for
   this epic.

## Related Issues

- **Epic 28: HSK 1–2 + Top 200 Dataset** _(link to [`README.md`](README.md))_ (Parent)
- **Story 28.5: Top 200 Casual Rank** _(link to [`story-28-5-top-200-casual-rank.md`](story-28-5-top-200-casual-rank.md))_ (Predecessor — defines the ranked set)
- **Story 28.10: The Seed-Count Gate** _(link to [`story-28-10-seed-count-gate.md`](story-28-10-seed-count-gate.md))_ (Consumer — asserts the 200)
- **TTS audio pipeline guide** _(link to [`docs/guides/integrations/tts-audio-pipeline.md`](../../guides/integrations/tts-audio-pipeline.md))_ (Reference — how audio is delivered today)
- **Epic 38 — Fast Casual Loop** _(link to [`epic-38.md`](../../planning/epics/epic-38.md))_ (Receiver — pre-generated two-speed audio assets, recorded 2026-12-14)

## Implementation Status

- **Status**: planned
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: TBD
