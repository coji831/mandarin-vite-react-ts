---
name: epic-build
description: "Phase 2 of the lifecycle: building one story — the pre-implementation checks, the change, the story doc's verification table, the Tier 1 gates and the one commit per story."
user-invocable: true
---

# Phase 2 — Build a story

One story is one commit: code, tests and the story doc together. Review fixes are amended into that
commit before it lands; there are no follow-up fix commits.

Work on the epic branch, never on `main`.

## Before you touch code

1. **Find the pattern that already exists.** Search for a sibling implementation first; a second way to do
   a solved thing is the defect.
2. **Verify the structure you are about to touch** — the route constant in `paths.ts`, the service, the
   store, the component's registry entry. Read, do not assume.
3. **Check the data source**: which endpoint, which content file, which fallback a guest gets.

## The change

- The smallest change that satisfies the AC; nothing unrelated moved.
- A new branch of logic has a test; a bug fix has a test that failed before it.
- Types are real, not `any`; a new public symbol has a named interface.
- A new component has a registry entry, a story and its state set.

## The roadmap's build checks

Do what the epic's roadmap (`docs/planning/epics-*.md`) asks of each story, such as the screen checks and how a
difference from a binding reference is recorded.

## The story doc

Fill the story doc's **Verification** table (command -> result) and **Status** (`completed`, what
landed). Leave the SHA out; `npm run epic:close` derives it. The commit and its tests are the
record: no implementation prose.

## Exit gate

The story's AC is true against the code, the Tier 1 gates pass (`quality-gates`), and the owner has said
**"commit allowed"** — an ambiguous "go ahead" is not permission. Then make the one commit.

Hand off to the next story, or to `epic-close` when this was the epic's last.
