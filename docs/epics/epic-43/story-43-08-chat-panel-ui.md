---
purpose: "Story 43-08 — Conversation chat panel on the detail archetype (Focus), Storybook-first, components only; blocked on the spine change"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 43-08: Chat panel UI

**Status:** planned

**Blocked:** spine change required for Transcript, turn bubble, streaming caret and streaming live region — owner to raise in spine (README decision D7). Do not start until the spine change lands.

## Requirement

**As a** learner, **I want** a chat panel that shows my turns and the streaming answer, **so that** I can follow the conversation.

The panel is the `detail` archetype (Focus), using `useFocusTrap` (`apps/frontend/src/shared/hooks/useFocusTrap.ts`) and registry components only.

### Acceptance criteria

- [ ] Streaming turns render through Transcript and turn bubble; verify in Storybook (component surface, no page story).
- [ ] The guest turn counter is a `Chip` in the top-bar peek; verify with a test.
- [ ] Quota notice, inline error with retry, empty, loading and offline states render per the README design note; verify with a test per state.
- [ ] Accessibility points in the README design note are met; verify with the `a11y-floor` checks.

### Rules

- Components only. No page story and no page shell. Page anatomy follows `docs/guides/design/page-archetypes.md`.
- Tokens only: every value reads `var(--token)`.

## Verification

| Command                               | Result                            |
| ------------------------------------- | --------------------------------- |
| `quality-gates` Tier 1 (rows 1-5, 21) | not run — blocked on spine change |

## Status

- Commits: none yet.
- Not done / limitations: all. Blocked on the spine change; depends on 43-07.
