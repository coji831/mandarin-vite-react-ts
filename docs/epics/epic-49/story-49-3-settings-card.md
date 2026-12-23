---
purpose: "Story 49-3 - script store, useHanzi hook and the Characters settings card"
status: completed
last-verified: 2026-12-23
type: story
---

# Story 49-3: Store, hook and settings card

**Status:** completed

## Requirement

**As a** learner or guest, **I want** a switch in settings with a live preview, **so that** I can choose the script I read.

Owner of the work: frontend-engineer. Needs 49-1 and 49-2. The [design note](README.md#design-note-ui-epics-only) is the UI contract.

### Acceptance criteria

- [x] Every state in the design note renders as described, covered by MSW tests.
- [x] A guest sends no preference request and keeps the choice for the session only.
- [x] An identity change resets the script to simplified, then fetches the new identity's preference.
- [x] The map is not downloaded while the script is simplified.
- [x] The CC-CEDICT attribution is visible in the card in every state.
- [x] A `:lang(zh-Hant)` font rule applies the traditional font stack.

### Rules

- Files: `apps/frontend/src/shared/{store/scriptStore.ts, hooks/useHanzi.ts, services/scriptPreferenceService.ts}`, `apps/frontend/src/features/script-preference/**`, `apps/frontend/src/App.tsx`, `apps/frontend/src/pages/SettingsPage.tsx`, `apps/frontend/src/mocks`, `apps/frontend/src/styles/globals.css`.
- Update the component registry if `npm run check:registry-stories` requires it.
- No component or hook calls `apiClient`; `shared/` does not import `features/`.

## Verification

| Command                            | Result                                                                                 |
| ---------------------------------- | -------------------------------------------------------------------------------------- |
| `npm run format:check`             | pass                                                                                   |
| `npm run lint`                     | pass, 0 errors (32 warnings, none in this story's files)                               |
| `npm run lint:css` (frontend)      | pass, 0 errors                                                                         |
| `npm test`                         | pass                                                                                   |
| `npm run build`                    | pass; the script map is its own chunk                                                  |
| `npm run check:design-parity`      | pass                                                                                   |
| `npm run check:class-catalog`      | pass after regeneration                                                                |
| `npm run check:registry-stories`   | pass                                                                                   |
| `npx vitest run script-preference` | pass, 13 card tests and 10 stories with the accessibility check                        |
| Dev server, guest, `/settings`     | map requested only after switching on; `zh-Hant` text takes the traditional font stack |

The registered-learner path was checked with MSW only; no backend ran.

## Status

- Commits: one, `feat(epic-49): add traditional script setting card`
- Landed: `useScriptStore`, `useHanzi`, the script preference service, the `script-preference` feature (card, view with stories, identity sync) and the `:lang(zh-Hant)` rule.
- Beyond the listed files: `vite.config.ts` keeps the map out of the `shared` chunk, `shared/script/loadScriptMap.ts` holds the dynamic import, and a `.text-underline` utility was added so the card's inline links pass the accessibility check.
- `useHanzi` also returns `lang`, set only once text is converted, for the wiring stories.
- Review fix: Retry after a failed map download reloads the page. In Chromium 149 against a production build with
  the map chunk blocked, then unblocked, the earlier Retry sent no new request (the failed `import()` is cached); the
  reload fetched the chunk and cleared the alert. Offline, the alert shows no Retry.
- Not done / limitations: the reload check was run in Chromium only, as a guest.
