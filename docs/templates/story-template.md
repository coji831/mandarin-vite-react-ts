---
purpose: Copyable story doc template (docs/epics/epic-NN/story-N-M.md)
status: active
last-verified: 2026-12-27
type: template
---

# Story Doc Template

One story doc per story, beside the epic README in `docs/epics/epic-NN/`. About ten lines of requirement,
a verification table and the status. The commit and its tests are the record: no implementation prose.

```markdown
# Story NN-M: <short title>

**Status:** <planned | in-progress | completed | parked | retired | deferred>

## Requirement

**As a** <role>, **I want** <action>, **so that** <benefit>.

<One sentence of context the acceptance criteria do not carry.>

### Acceptance criteria

- [ ] <short, testable criterion and how to verify it>
- [ ] <short, testable criterion and how to verify it>

### Screens (UI stories only; omit otherwise)

| Screen         | Frame                      | Controls (variant · text → target)  | States                                              | Value sources          |
| -------------- | -------------------------- | ----------------------------------- | --------------------------------------------------- | ---------------------- |
| <wireframe id> | <frame from the wireframe> | <element · variant · text → target> | <spine set; rows that do not apply with the reason> | <source of each value> |

### Rules

- <a constraint a reviewer would otherwise have to ask about>

## Verification

| Command                              | Result                                 |
| ------------------------------------ | -------------------------------------- |
| `npm run <a script in package.json>` | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed — the SHA is derived from git by `npm run epic:close` at close>
- Not done / limitations: <what was left, and where it went>
```
