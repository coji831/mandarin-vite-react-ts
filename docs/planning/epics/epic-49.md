---
purpose: "Traditional Characters — the pre-existing deferred epic, renumbered from 41. Not scheduled; kept so its scope and its re-derivation condition survive the rescope."
status: ratified
last-verified: 2026-12-23
type: planning
epic-status: in-progress
dependencies: [35, 37, 39]
---

# Epic 49 — Traditional Characters _(deferred)_

**Goal:** offer a traditional-character presentation layer for learners whose context requires it
(Taiwan, Hong Kong, overseas communities, classical texts), without forking the content.

**Boundary — IN:** a per-learner display preference; the character mapping layer over the existing
`Character` rows (`traditional` already exists as a column); and the settings surface that carries it.
_(Measured 2026-12-16: `Character.traditional String?` exists — `apps/backend/prisma/schema.prisma:230`,
"null if same as glyph" — but only 2 of the 2,971 rows in `content/characters/characters.json` carry a
value (爱→愛, 没→沒); the Character Hub already renders that badge
(`apps/frontend/src/features/character-hub/components/HubIdentityCard/HubIdentityCard.tsx:93`). The
mapping dataset itself is a build — Epic 49 BR README Story 41.1 — not existing data.)_

**Boundary — NON-GOALS (OUT):** a second content corpus; per-track variants; traditional-first authoring.

**Carried constraint (A41, re-derived):** the original plan gated the toggle to Phase 4+ and persisted it
on the backend. Both were written before L1/L2, so at BR they must be re-derived against the current
model: **there are no content walls** (so a phase gate on the toggle is not permitted), and **persistence
is the registration incentive** (so the preference follows the same rule as every other persisted
setting). The control lives on a `settings`-archetype surface, not in the global navigation. A
non-blocking readiness hint is permitted (L2/L6; the BR README's 2026-10-26 note turns the Phase-4 gate
into a soft signal); a hard lock on the toggle is not (recorded 2026-12-16).

**Rough AC (3):**

1. A registered learner can switch script and see the change across reader, practice and review.
2. A guest can switch for the session; the preference is not persisted server-side for guests (L1).
3. No content or route is gated on the preference, and no quiz item requires traditional forms.

**UI scope:** `UI: settings archetype — a single toggle with a live preview. Resolves at BR against spine.`

**Dependencies:** needs 35, 37 (the settings surface it joins — `epic-37.md` Incoming from Epic 30)
and 39 (the reader); all earlier-closing (clause 2). Independent of everything else. Not scheduled
in 27–48. _(Corrected 2026-12-16: was "needs 35 (the Standard track's surfaces)" — the body's note
needs the settings surface (37 owns it) and the reader (39); 35 stays as the deferred-after anchor.
Roadmap DAG / Blocks update requested in the audit report.)_

**Close criteria:** unchanged from the original epic, deferred; no work starts until the owner schedules it.

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

- **What does A41 require?** Re-derive the toggle against BM-1: no phase/content wall (L2/L6), the
  guest's preference session-local (L1), persistence is the register incentive, and the control moves
  from global nav to a `settings`-archetype surface. → roadmap `epics-25-49.md:219-222` (A41) +
  `docs/business/business-model.md:144-149` (L1, L2, L6).
- **Is the `settings` archetype real, and where is the surface today?** Yes —
  `docs/guides/design/page-archetypes.md:223` §4 `settings` (Browse, 1000px); the app has `/settings`
  (`settings_page`, `apps/frontend/src/shared/constants/paths.ts:14`) rendered by
  `apps/frontend/src/pages/SettingsPage.tsx` — a placeholder ("Preferences will live here"). Epic 37
  owns the deferred settings surface (`epic-37.md` Incoming from Epic 30).
- **Which component is the toggle?** Spine `Switch` (exported by `@coji831/spine-react` 0.10.0, in
  `.github/component-registry.json`); the settings composition-map maps `toggle: Switch`
  (`page-archetypes.md:247`). No new component.
- **What does a guest get?** Session-local only — L1: "guest demo quota of ALL features (bounded,
  session-local); persistence is the primary register incentive"
  (`docs/business/business-model.md:144`); matches AC2.
- **Is a Phase 4+ wall allowed?** No hard wall — L2 (soft readiness; `PhaseGate` lock removed for
  registered users; gates → recommendations, `business-model.md:145`) and L6 (roadmap theory = a
  priority layer, not a lock, `:149`); a non-blocking readiness hint is permitted (BR README's
  2026-10-26 note).
- **Does the traditional mapping data exist?** The column does (`Character.traditional`,
  `schema.prisma:230`); the data does not — 2 of 2,971 characters have a value. An in-repo source
  exists: `content/seed/phase1/cc-cedict-entries.json` (124,457 entries with `traditional`/`simplified`
  pairs) and `data/CC-CEDICT/cedict_1_0_ts_utf-8_mdbg.txt`; CC-CEDICT is recorded as CC BY-SA 4.0 in
  `docs/business-requirements/archive/epic-23-idiom-database/README.md:9`.
- **Which surfaces does the toggle change?** The BR README lists all character display (Learn tabs,
  Character Hub, Graded Readers, Grammar examples, Chengyu) and says UI text, Pinyin display and user
  settings are unchanged; AC1's reader/practice/review are the minimum set.
- **Is anything in the plan waiting on it?** No — only Epic 35's Blocks line names 49; no dependency
  line anywhere lists 49; 49 is excluded from the v1 closing order (roadmap DAG).
- **What did A41 change from the original plan?** The BR README's `story 41.1/41.2` still carry a nav
  toggle, a Phase 4+ gate and a backend-persisted preference (stale at BR time — this epic file is the
  plan of record, not that README).

**Owner-only decisions:**

- **Is 49 scheduled at all, and when?** Recommended default: keep deferred (post-v1); no work starts
  until the owner schedules it.
- **Which traditional forms (Taiwan/Hong Kong variants, one-to-many like 面/面·麵)?** Recommended
  default: CC-CEDICT's mapping as-is, one preferred traditional form per simplified character;
  ambiguous mappings fall back to the simplified glyph.
- **Does the preference sync for registered learners (a stored column)?** Recommended default: yes —
  one nullable column on the learner record via the settings surface; guests session-only.
- **CC-CEDICT attribution/licence wording?** Recommended default: CC BY-SA 4.0 attribution in content
  credits, as the chengyu dataset already carries.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
