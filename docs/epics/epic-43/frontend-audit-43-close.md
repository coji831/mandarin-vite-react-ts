---
purpose: "Epic 43 close gate 11 (frontend audit): machine gates, scope and findings for the assistant conversation surface"
status: active
last-verified: 2026-12-21
type: implementation
---

# Frontend audit, Epic 43 close (gate 11)

**Date:** 2026-12-21 · **Scope:** `apps/frontend/src/features/assistant` (components, hooks, services), `apps/frontend/src/pages/learn/assistant`, the SSE client, the stories and the e2e. **Skill:** `.claude/skills/frontend-audit/SKILL.md`.

## Machine gates

| Check                            | Command                                                                                      | Result                                                                                        |
| -------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Foundation design audit          | `npm run design-audit:foundation`                                                            | rc 0, 0 page-anatomy findings of 681 total (`logs/close43-g11-design-audit-foundation-*.log`) |
| Story tests, axe gate            | `npm run test-storybook --workspace=@mandarin/frontend`                                      | rc 0 (`logs/close43-g7a-*.log`)                                                               |
| Registry stories, page inventory | `npm run check:registry-stories`, `npm run check:page-inventory`                             | rc 0                                                                                          |
| Token and magic-value scan       | grep for hex colours and pixel literals in `features/assistant`, excluding stories and tests | 0 hits                                                                                        |
| Shared-call boundary             | grep for `apiClient` in `features/assistant/components`                                      | 0 hits                                                                                        |

## Structure review

- Spine imports are made at the call site from `@coji831/spine-react` (`AssistantChatView.tsx`: `Alert`, `Button`, `Empty`, `Spinner`, `Textarea`; `AssistantPage.tsx`: `Chip`). Nothing is re-exported through `src/shared/components/index.tsx`.
- The four spine gaps (transcript, turn bubble, streaming caret, streaming live region) are local stand-ins in `features/assistant/components/`, recorded as decision D7 in the epic README. Swap target: spine issue https://github.com/coji831/spine/issues/1 (open at close).
- `AssistantPage` composes `PageShell` -> `PageStack` -> `PageHeader` and does not use `PageGrid`. This is intentional: the rendered `role=list` of `PageGrid` conflicts with the chat region. The page-inventory entry for `/learn/assistant` is `detail`/`focus`, `status: conforms`, and `check:page-inventory` passes.

## Findings

| #   | Surface                                     | Finding                                                                                                                                      | Part and item                             | Severity | Disposition                                                              |
| --- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | -------- | ------------------------------------------------------------------------ |
| F1  | Transcript, turn bubble, caret, live region | Local stand-ins for spine gaps                                                                                                               | Part 2 (component tier); spine vocabulary | MEDIUM   | Accepted, tracked by spine issue 1; swap when spine ships the components |
| F2  | Guest turn counter                          | Counter sits in the page header, not the top-bar peek, and counts turns sent this session rather than the server's daily quota               | Part 1, state and honesty of the counter  | LOW      | Recorded in 43-08 limitations; the server enforces the cap               |
| F3  | Full 12-fundamental rubric                  | Per-surface rubric scoring was not re-walked in this close pass; the check relied on the machine gates and the 43-08 and 43-09 story reviews | Part 1 coverage                           | LOW      | Limitation of this close record, not a defect found                      |

**Summary:** 0 HIGH, 1 MEDIUM (accepted), 2 LOW. Gate 11: **PASS**, with the limitation in F3 stated.
