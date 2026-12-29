---
purpose: Area index for ratified planning docs — epics 25–49 + the D7 backend shell-swap track
status: active
last-verified: 2026-12-16
type: area-index
---

# Planning

**Last Updated:** December 16, 2026

Ratified planning documents for the 25–49 epic arc (dual-path product track + retained platform track). These are the committed source of record for epics 25–49 and the D7 backend shell-swap track. The epic plan also carries a "Design-System (Spine) Adoption Track" section (added 2026-10-24), which governs how the remaining spine adoption attaches to the UI-carrying epics.

## Closure contract (epics 27–49)

Recorded 2026-12-16 from the approved epic-plan repair. An epic may depend on another epic for
_start order_, never for _closing_. The eight clauses hold for every epic file under
[`epics/`](epics/) and for the roadmap in [`epics-25-49.md`](epics-25-49.md):

1. **Close rule.** Epic X closes on X's own stories. No AC of X may require an artefact owned by a
   not-yet-closed epic Y ≠ X. Sole declared exception: **Epic 48** (release readiness) assembles 31–47
   (32/33 included).
2. **A dependency edge is start order, not a close condition.** An edge to a shipped epic (27–30) or an
   earlier-closing epic is legal; an edge that a story cannot satisfy until a peer closes is a defect.
3. **Seam contract is the only cross-epic close mechanism.** A named, committed artefact in
   `packages/shared-types` / `packages/shared-constants` / `ROUTE_PATTERNS` / the error contract / the
   `ActivityEvent` union / a Prisma column / `GATE_THRESHOLDS` (`apps/backend/src/config/gate-thresholds.ts`).
   One owner lands it as the epic's first story; consumers never redeclare it locally.
4. **One owner per contract.** If two epics need the same value or surface, one owns the contract and
   the other is an adapter/provider — no "contract here, provider there" mutual edges.
5. **Consumers close on fakes/fixtures.** Consumer tests inject an in-memory fake, fixture events or a
   stubbed route written against the contract; the conformance test (all providers satisfy the shared
   type) lives in the owner epic.
6. **Moving beats waiting.** If an AC needs a later epic, the story moves to that epic (receiving note
   recorded there); a blocked epic splits M1 (closable) / M2 (moved).
7. **Events belong to the taxonomy (32).** Every event a metrics epic (47) names is a member of 32's
   `ActivityEvent` union and is emitted by the delivering epic; 47 tests on fixture events.
8. **The roadmap derives from dependency lines.** The block table and critical path may not encode an
   order the epic's `Dependencies:` line does not state.
9. **Dependencies sit behind the epic** (recorded 2026-12-17). Every number on epic N's `Dependencies:`
   line is lower than N — the number **is** the build order, so a prerequisite is always earlier in it
   and the plan reads top to bottom. An epic starts only when every dependency is closed. Both checks
   are mechanical: each epic file's front-matter carries `epic-status` (`planned` / `in-progress` /
   `completed` / `completed-with-gaps` / `deferred`) and `dependencies` (the machine-readable mirror of its line), and
   `npm run epic:ready -- NN` fails on a dependency that is not behind the epic or not closed. Closed is
   `completed`, or `completed-with-gaps` with the gaps recorded in the epic's pack.

## Contents

| Document                                                | Description                                                                                                        |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| [Epic Plan 25–49](epics-25-49.md)                       | Ratified epic plan: dual-path product + retained platform epics 25–49, sequencing, DAG, decision record OI-1…OI-10 |
| [Epics 50–58](epics-50-58.md)                           | UI redesign roadmap: two feature sets under five tabs, with its build and audit process                            |
| [Epic files 27–49](epics/epic-27.md)                    | One planning file per epic (ordered by build sequence; pinned targets are 27–49)                                   |
| [Re-slice Notes](re-slice-notes.md)                     | Historical record of the pre-rescope re-slice (old numbering; kept as history)                                     |
| [Resolved Open Items OI-1…OI-10](open-items-oi-1-10.md) | Decision record for open items OI-1 to OI-10 raised during the 25–40 re-slice                                      |

## Ratified anchors

- **BM-1** — the ratified business model (demo-guest + data-driven learning road): [`docs/business/business-model.md`](../business/business-model.md)
- **D1/D7** — backend-framework + migrate-vs-rebuild decisions (**NestJS 11**, owner-approved 2026-08-17)

## Where BRs live

From epic 31 on, an epic's business requirements are **one pack under [`docs/epics/epic-NN/`](../epics/README.md)** —
a `README.md` from `docs/templates/epic-readme-template.md` plus one `story-N-M.md` per story from
`docs/templates/story-template.md`. The [`docs/business-requirements/`](../business-requirements/) +
[`docs/issue-implementation/`](../issue-implementation/) pair is the record for epics 27–30 only and is not
extended. Epics 34, 42 and 43 (old 29, 30 and 31) land on the NestJS shell delivered by the D7 track
(re-scoped `epic-24-nestjs-shell-migration`).
