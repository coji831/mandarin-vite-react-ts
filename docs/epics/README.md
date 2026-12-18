---
purpose: "Epic doc packs for epics 31 and later — one folder per epic with a README and one story doc per story"
status: active
last-verified: 2026-12-19
type: area-index
---

# Epic packs

From epic 31 on, an epic's documentation is one pack under `docs/epics/epic-NN/`:

- `README.md` — goal, scope in/out, seam contracts, story table, acceptance criteria, deferrals, and the
  verification table written at close. Start from `docs/templates/epic-readme-template.md`.
- `story-N-M.md` — one per story: Requirement (statement, AC, rules), Verification (command -> result)
  and Status (commit SHA). Start from `docs/templates/story-template.md`. A status is one word from the
  epic vocabulary — `planned`, `in-progress`, `completed`, `parked`, `retired`, `deferred`.

The skills that drive the pack are `epic-plan`, `epic-build`, `epic-close` and `ship-pr`
(`.claude/skills/`); the gate table is `quality-gates`.

The mirrored pair under `docs/business-requirements/` and `docs/issue-implementation/` is the record for
epics 27-30 only and is not extended for new epics. An epic's folder moves to `archive/` in a batch pass
after it ships — the archive runbook is in the `epic-close` skill.
