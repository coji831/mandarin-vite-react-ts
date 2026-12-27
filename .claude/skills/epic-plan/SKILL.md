---
name: epic-plan
description: "Phase 1: plan an epic — scope, binding text, the epic README + story docs, a design note for UI epics."
user-invocable: true
---

# Phase 1 — Plan an epic

One pack under `docs/epics/epic-NN/`: the epic `README.md` + one story doc per story; a UI epic's
design note is the README's `## Design note (UI epics only)` section. Templates:
`docs/templates/epic-readme-template.md`, `story-template.md`; a structural change edits the template.

1. **Readiness first**: `npm run epic:ready -- NN`. BLOCKED → stop: do not plan, no branch. Else read
   the roadmap row in `docs/planning/epics-*.md` and the epic file under `docs/planning/epics/`.
   Plan-level pre-answers and the epic's `## BR pre-answers` settle what they answer — do not ask the
   owner. On disagreement the `Dependencies:` line and the epic file win (clause 8).
2. **Re-measure every premise an amendment names** — read its premises again from the tree.
3. **Write the README**: goal, scope in/out, seam contracts (the types, routes, events it owns), story
   table, AC, each deferral closed by an epic number, a named satellite, an `EXP-0x` id or `not v1`.
4. **One short story doc per story**: Requirement (statement, AC, rules) in ~ten lines; status one word
   of `planned`, `in-progress`, `completed`, `parked`, `retired`, `deferred`.
5. **Name the edge cases**: guest, empty, error, loading, offline.
6. **Design note (README section) only if the epic has UI**: component set per surface + state list
   (default, hover, focus-visible, active, disabled, loading, empty, error). Resolve to a
   `@coji831/spine-react` export (`spine://components/{name}`) or spine token first — the barrel holds
   only this repo's components; a spine gap (audio, ink, tokenized text) is a spine change or a scope
   question, not a local build.

7. **Wireframed**: list screens owned and affected; AC name placement and control look, spine
   components included.

## Exit gate

The owner has approved the scope and, when there is UI, the design. The plan is one commit.

Epics 50 onward: **stop** after the plan and wait for the owner's plan review; do not start building.

Hand off to `epic-build`.
