<!-- Fill these sections from the epic close record. Target 2.5 KB or less; never copy instruction text. PRs are created on request. -->

## Summary

- <what this PR delivers>
- <the problem it solves>
- <why now>

## Stories / commits

| Story / step | Commit  | Status |
| ------------ | ------- | ------ |
| <epic plan>  | `<sha>` | done   |
| <story NN-M> | `<sha>` | done   |

One PR per epic; the commit is the review unit. Review each commit against its AC.

## Verification

| Gate    | Command                                                     | Result                          |
| ------- | ----------------------------------------------------------- | ------------------------------- |
| CI `ci` | format, lint, typecheck, build, `test:full`, commit-message | <pass / fail>                   |
| Tier 1  | `quality-gates` rows 1-5 and 21                             | <pass / fail>                   |
| Tier 2  | `quality-gates` rows 6-20                                   | <pass, or the key failure line> |

Pre-existing reds: <known-failures row, or "none">. Gate table: `.claude/skills/quality-gates/SKILL.md`.

## Not done / limitations

- <what was left behind, and the epic or issue that receives it>

## Docs links

- <epic pack under docs/epics/, or the BR/impl pair for epics 27-30>
- <design or architecture doc, when changed>
