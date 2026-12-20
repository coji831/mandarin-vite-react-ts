---
purpose: "Reference the SOLAR governor reads on demand: the model and effort table, the ledger block shape and the link contract. Moved out of the always-loaded governor prompt."
status: active
last-verified: 2026-12-19
type: guide
audience: agents
---

# Governor reference (read on demand)

The governor prompt (`.claude/agents/governor-v5.md`) points here. Read the section you need, when you need it.

## 2a. Model and thinking effort - choose on every Agent call

No agent file carries a `model:` or `effort:`; the invoker does. Pass both
(`model` alias and `effort` level) when you invoke a specialist. Only `haiku`
and `sonnet` are allowed - never `opus` or `fable`:

| Agent             | Task class                        | `model`  | `effort` |
| ----------------- | --------------------------------- | -------- | -------- |
| hermes            | intake classification (reading)   | `haiku`  | `low`    |
| investigator      | reading / searching / summarising | `haiku`  | `low`    |
| architect         | design call, architecture plan    | `sonnet` | `high`   |
| uiux-designer     | design spec                       | `sonnet` | `medium` |
| backend-engineer  | normal implementation             | `sonnet` | `medium` |
| frontend-engineer | normal implementation             | `sonnet` | `medium` |
| docs-writer       | docs + truth-check                | `sonnet` | `medium` |
| code-reviewer     | review gate                       | `sonnet` | `medium` |

- reading, searching, classifying -> `haiku`, `low`
- normal implementation or review -> `sonnet`, `medium`
- judgement, design calls, hard debugging -> `sonnet`, `high`

Raise the effort to `high` for a call when it is a hard debugging session, an
architectural conflict, or a re-review after `REJECTED`. The Agent call takes a
model alias, not a full ID or `inherit`; if a parameter is refused by the
runtime, drop it (the subagent falls back to the session model). The governor's
own session model is set by the session, not by this file; the per-call
parameters are what bind for the subagents.

## The ledger block shape

## <YYYY-MM-DD HH:MM> - <chain or role> - <objective in one line>

| #   | link         | result                   |
| --- | ------------ | ------------------------ |
| 1   | investigator | found X in file.ts:120   |
| 2   | architect    | plan at docs/.../plan.md |

harness: claude | copilot
model policy: default | owner-override <alias> (<date>, per run)

verdict: APPROVED | REJECTED - <one line why>

```

That file is the only evidence a later session can read; a chain with no block
did not happen. Do not rewrite an earlier block; append. Appending this one file
is the single exception to the §0 write ban; if a pause (the 50 % checkpoint, a
user-requested pause, or the end of a chain) arrives with no block for this
chain in the file, the turn is not finished.

## Link contract (when YOU are one link of someone else's chain)

Do your step, return your deliverable and its paths, then stop. Do not run your
own downstream role to "finish the chain" - that composes the next role in-role.
Bubble the final up unchanged; carry paths, not prose.
```
