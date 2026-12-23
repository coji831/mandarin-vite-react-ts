---
purpose: "Story 49-3 - script store, useHanzi hook and the Characters settings card"
status: planned
last-verified: 2026-12-23
type: story
---

# Story 49-3: Store, hook and settings card

**Status:** planned

## Requirement

**As a** learner or guest, **I want** a switch in settings with a live preview, **so that** I can choose the script I read.

Owner of the work: frontend-engineer. Needs 49-1 and 49-2. The [design note](README.md#design-note-ui-epics-only) is the UI contract.

### Acceptance criteria

- [ ] Every state in the design note renders as described, covered by MSW tests.
- [ ] A guest sends no preference request and keeps the choice for the session only.
- [ ] An identity change resets the script to simplified, then fetches the new identity's preference.
- [ ] The map is not downloaded while the script is simplified.
- [ ] The CC-CEDICT attribution is visible in the card in every state.
- [ ] A `:lang(zh-Hant)` font rule applies the traditional font stack.

### Rules

- Files: `apps/frontend/src/shared/{store/scriptStore.ts, hooks/useHanzi.ts, services/scriptPreferenceService.ts}`, `apps/frontend/src/features/script-preference/**`, `apps/frontend/src/App.tsx`, `apps/frontend/src/pages/SettingsPage.tsx`, `apps/frontend/src/mocks`, `apps/frontend/src/styles/globals.css`.
- Update the component registry if `npm run check:registry-stories` requires it.
- No component or hook calls `apiClient`; `shared/` does not import `features/`.

## Verification

| Command                       | Result  |
| ----------------------------- | ------- |
| `npm test`                    | not run |
| `npm run build`               | not run |
| `npm run check:design-parity` | not run |

## Status

- Commits: none yet
- Not done / limitations: none recorded
