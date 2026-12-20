---
purpose: "Story 43-08 — Conversation chat panel on the detail archetype (Focus), Storybook-first, components only; local transcript stand-ins while the spine gap is open"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 43-08: Chat panel UI

**Status:** completed

**Spine gap:** Transcript, turn bubble, streaming caret and streaming live region are not in `@coji831/spine-react`. Owner decision: build local stand-ins now and swap to spine exports once spine ships them. Spine request: see the issue recorded under Status.

## Requirement

**As a** learner, **I want** a chat panel that shows my turns and the streaming answer, **so that** I can follow the conversation.

The panel is the `detail` archetype (Focus), using `useFocusTrap` (`apps/frontend/src/shared/hooks/useFocusTrap.ts`) and registry components only.

### Acceptance criteria

- [x] Streaming turns render through Transcript and turn bubble; verify in Storybook (component surface, no page story).
- [x] The guest turn counter is a `Chip` in the top-bar peek; verify with a test. (Placed in the page header slot: the top bar has no slot for page content, so the Chip sits in the header. See Status.)
- [x] Quota notice, inline error with retry, empty, loading and offline states render per the README design note; verify with a test per state.
- [x] Accessibility points in the README design note are met; verify with the `a11y-floor` checks.

### Rules

- Components only. No page story and no page shell. Page anatomy follows `docs/guides/design/page-archetypes.md`.
- Tokens only: every value reads `var(--token)`.

## Verification

| Command                                                               | Result                                                                                                                                                 |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run format:check`                                                | pass (all matched files use Prettier code style)                                                                                                       |
| `npm run lint`                                                        | pass (0 errors; warnings only in files outside this story)                                                                                             |
| `npm run lint:css --workspace=@mandarin/frontend`                     | pass (exit 0; warnings only in files outside this story)                                                                                               |
| `npm run build`                                                       | pass (tsc build clean; vite build built)                                                                                                               |
| `npm test`                                                            | pass (changed scope: 9 files / 122 tests; 14 / 75; 10 / 100; 3 / 82 across the four vitest projects)                                                   |
| `npm run test:full`                                                   | pass (both suite summaries: 263 files / 2759 tests and 263 files / 2060 tests; no failures; the three backend scan failures recorded earlier are gone) |
| `npx vitest run src/features/assistant` (apps/frontend, review fixes) | pass (10 files, 57 tests: retry after a server error event as a new turn, `useTranscriptScroll` threshold and autoscroll gating)                       |
| `npm run build` (review fixes; frontend type-check)                   | pass (tsc build and vite build clean)                                                                                                                  |
| `npm run design-audit:foundation`                                     | pass (page-anatomy, mode/chrome, session findings: 0)                                                                                                  |
| `npm run design-audit` (grep on assistant files)                      | clean (no findings for `features/assistant` or `pages/learn/assistant`)                                                                                |
| `npm run check:page-inventory`                                        | pass (27 entries: 25 conforms, 2 diverges; `/learn/assistant` conforms)                                                                                |
| `npm run check:registry-stories`                                      | pass (42 shared components; feature rows documented in the registry)                                                                                   |
| `npm run check:module-boundaries`                                     | pass (direction rule clean)                                                                                                                            |
| `npm run check:closure`                                               | pass (0 genuinely dangling custom properties)                                                                                                          |
| `npm run check:class-catalog`                                         | pass (160 classes, up to date)                                                                                                                         |
| Storybook story project (`vitest` storybook run, a11y axe gate)       | pass for `ChatTranscript`, `TurnBubble`, `StreamingCaret`, `StreamingLiveRegion` stories                                                               |

## Status

- Landed: local `ChatTranscript`, `TurnBubble`, `StreamingCaret`, `StreamingLiveRegion`, the composed `AssistantChatView` (spine `Textarea`, `Button`, `Alert`, `Empty`, `Spinner`, `Chip` in the page header), the `useAssistantConversation` and `useTranscriptScroll` hooks over the 43-07 services, the `/learn/assistant` route with its page-inventory row, component stories, and tests for each state.
- Spine request: https://github.com/coji831/spine/issues/1
- Not done / limitations: the guest turn counter counts turns sent in this session, not the server's daily quota (the server enforces the cap; the client does not read remaining quota). The counter sits in the page header, not the top-bar peek, because the top bar exposes no page-content slot. E2E is 43-09; the verification artifact is 43-10.
