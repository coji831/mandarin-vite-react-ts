---
purpose: "Traditional Characters — the pre-existing deferred epic, renumbered from 41. Not scheduled; kept so its scope and its re-derivation condition survive the rescope."
status: ratified
last-verified: 2026-12-12
type: planning
---

# Epic 49 — Traditional Characters _(deferred)_

**Goal:** offer a traditional-character presentation layer for learners whose context requires it
(Taiwan, Hong Kong, overseas communities, classical texts), without forking the content.

**Boundary — IN:** a per-learner display preference; the character mapping layer over the existing
`Character` rows (`traditional` already exists as a column); and the settings surface that carries it.

**Boundary — NON-GOALS (OUT):** a second content corpus; per-track variants; traditional-first authoring.

**Carried constraint (A41, re-derived):** the original plan gated the toggle to Phase 4+ and persisted it
on the backend. Both were written before L1/L2, so at BR they must be re-derived against the current
model: **there are no content walls** (so a phase gate on the toggle is not permitted), and **persistence
is the registration incentive** (so the preference follows the same rule as every other persisted
setting). The control lives on a `settings`-archetype surface, not in the global navigation.

**Rough AC (3):**

1. A registered learner can switch script and see the change across reader, practice and review.
2. A guest can switch for the session; the preference is not persisted server-side for guests (L1).
3. No content or route is gated on the preference, and no quiz item requires traditional forms.

**UI scope:** `UI: settings archetype — a single toggle with a live preview. Resolves at BR against spine.`

**Dependencies:** needs 35 (the Standard track's surfaces); independent of everything else. Not scheduled
in 27–48.

**Close criteria:** unchanged from the original epic, deferred; no work starts until the owner schedules it.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
