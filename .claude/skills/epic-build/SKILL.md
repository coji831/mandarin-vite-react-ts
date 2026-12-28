---
name: epic-build
description: "Phase 2 of the lifecycle: build one story — checks, change, verification table, Tier 1 gates, one commit."
user-invocable: true
---

# Phase 2 — Build a story

One story is one commit: code, tests and the story doc together. Review fixes are amended into that
commit before it lands; there are no follow-up fix commits.

Work on the epic branch, never on `main`.

## Before you touch code

1. **Find the existing pattern** first; a second way to do a solved thing is the defect.
2. **Read the structure you will touch**: route constant in `paths.ts`, service, store, registry entry.
3. **Check the data source**: which endpoint, which content file, which fallback a guest gets.

## The change

- The smallest change that satisfies the AC; nothing unrelated moved.
- A new branch of logic has a test; a bug fix has a test that failed before it.
- A fake of server data is typed with the shared types, so a wrong field name fails the type check.
- Types are real, not `any`; a new public symbol has a named interface.
- A new component has a registry entry, a story and its state set.

## The roadmap's build checks

Do what the epic's roadmap (`docs/planning/epics-*.md`) asks of each story.

## The story doc

Fill the story doc's **Verification** table (command -> result) and **Status** (`completed`, what
landed). No SHA (`epic:close` derives it) and no implementation prose.

## Exit gate

The story's AC is true against the code, the Tier 1 gates pass (`quality-gates`), and the owner has said
**"commit allowed"** — an ambiguous "go ahead" is not permission. Then make the one commit.

Before the last story hands off: walk every change that crosses client and server on a real backend, as each
kind of user, and get `npm run check` and `npm run test:integration --workspace=@mandarin/backend` green.

Hand off to the next story, or to `epic-close` when this was the epic's last.
