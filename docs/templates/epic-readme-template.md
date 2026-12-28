---
purpose: Copyable epic pack README template (docs/epics/epic-NN/README.md)
status: active
last-verified: 2026-12-23
type: template
---

# Epic Pack — README Template

Epics 31 and later keep one pack under `docs/epics/epic-NN/`: this `README.md` plus one `story-N-M.md`
per story. The mirrored business-requirements / issue-implementation pair stays as the record for epics
27-30 only. The `epic-plan` and `epic-close` skills drive the pack.

```markdown
# Epic NN: <short title>

**Status:** <planned | in-progress | completed>

## Goal

<One or two sentences: the outcome this epic delivers and why now.>

## Scope

**In:** <what this epic delivers>
**Out:** <what it deliberately does not, and the epic that receives it>

## Seam contracts

<The types, routes and events this epic owns, so a consumer never needs this epic's code.>

- <type / route / event> — <shape or path> — <who consumes it>

## Stories

| #    | Story   | Status  | Commit |
| ---- | ------- | ------- | ------ |
| NN-1 | <title> | planned | —      |

## Acceptance criteria

- [ ] <short, testable criterion and how to verify it>

## Deferrals

- <what was deferred> -> epic <NN> (<why>)

## Launch preconditions

<Owner-run or launch-time states that a deploy depends on, each tagged OPERATING. Deferrals holds not-v1 items only.>

- **<Item> (OPERATING):** <what the owner executes outside the epic, and when>

## Verification (at close)

| Gate   | Command                | Result                          |
| ------ | ---------------------- | ------------------------------- |
| Tier 2 | `quality-gates` Tier 2 | <pass, or the key failure line> |

## Decisions

- **<Decision, date (YYYY-MM-DD)>** — <what was decided, who decided, and the source it cites.>

## Design note (UI epics only)

<Component set per surface and each component's state list: default, hover, focus-visible, active,
disabled, loading, empty, error.>
```
