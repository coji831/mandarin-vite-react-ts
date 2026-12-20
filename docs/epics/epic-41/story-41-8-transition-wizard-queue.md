---
purpose: "Story 41-8 — Transition wizard and gap queue (frontend, wizard and list archetypes)"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 41-8: Transition wizard and gap queue

**Status:** completed

## Requirement

**As a** learner switching paths, **I want** a four-step wizard and a readable queue, **so that** I see the lock and the cap before I commit.

Transition flow: wizard archetype, 720 px, focus (page-archetypes.md section 13). Gap queue: list archetype, 1200 px, browse.

### Acceptance criteria

- [ ] Wizard steps: review carryover, review residual by tier, confirm daily cap, result. Progress plus "Step N of 4" text; no `Stepper`.
- [x] AC7 (UI-FIX-06): Tier 2 rows show the badge "Unlocks after Tier 1 Recognition" and no lock icon.
- [x] AC7: the daily cap carries the Daily Bridge Cap tooltip with the README copy.
- [ ] Focus moves to the new step heading; step changes are announced in a live region.
- [ ] Offline: confirm is never auto-retried without its stored `Idempotency-Key`.

### Rules

- Tooltip import: confirm `Tooltip` from `@coji831/spine-react` at build time (it is absent from `.github/component-registry.json`); record the result here.
- Badge, Progress, Alert, Tooltip, RadioGroup, Input, Box, Empty from spine; Button and page shell from the repo.
- All eight states designed per surface.

## Verification

| Command                                                                 | Result                                                                 |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `npm run build --workspace=@mandarin/frontend` (tsc -b + vite build)    | pass                                                                   |
| `npm run test --workspace=@mandarin/frontend` (bridge wizard and queue) | pass: 7 files, 53 tests (service, hook, reducer, component, gap queue) |
| `npm run test:full --workspace=@mandarin/frontend`                      | pass: 249 files, 1944 tests                                            |
| `npm run format:check`                                                  | pass                                                                   |
| `npm run lint`                                                          | 0 errors (warnings pre-existing, none in bridge files)                 |
| `npm run lint:css --workspace=@mandarin/frontend`                       | 0 errors (warnings pre-existing)                                       |
| `npm run typecheck --workspace=@mandarin/backend`                       | pass                                                                   |
| `npm run design-audit:foundation`                                       | PASS, 0 page-anatomy, 0 mode/chrome findings                           |
| `npm run check:page-inventory`                                          | PASS (26 entries)                                                      |
| `npm run check:module-boundaries`, `npm run check:registry-stories`     | PASS                                                                   |
| `npm run check:closure`                                                 | 0 dangling custom properties                                           |

Tooltip import: `Tooltip` resolves from the installed `@coji831/spine-react@0.10.0` (exported from `dist/index.d.ts`). Recorded at build time, as the rule asks.

## Status

- Commits: one commit on `epic-41-path-switch-bridge` (`feat(epic-41): add transition wizard and gap queue`).
- Landed: `/learn/bridge/transition` route (`paths.ts`, `LearnRoutes.tsx`, `pageChrome.ts` focus mode, `.github/page-inventory.json` wizard entry); `useBridgeTransition` hook (step machine plus Idempotency-Key kept across retries, never auto-retried); `confirmBridgeTransition` service; `TransitionWizard` with four steps, Progress and "Step N of 4", live region, focus on step change, Tier 2 unlock badge, Daily Bridge Cap tooltip, pending and result states; guest renders null.
- Deviations: (1) the gap queue is step 2 of the wizard, not a separate 1200 px list page, because no item-list read route exists (the carryover read returns per-tier counts only); (2) the 41-7 `CarryoverSummary` is not mounted, since it wraps its own PageShell and nesting would break the anatomy law; step 1 reuses its data and copy; (3) complete (`POST items/:id/complete`) was not wired in the UI at the first landing, since no item ids reached the client (wired in the client-wiring follow-up below); (4) `RadioGroup` and `Input` are not used, since the cap is not learner-editable; (5) `packages/shared-constants/src/index.d.ts` gained `bridgeConfirm` and `bridgeItemComplete` typings (the runtime constants already existed) so the frontend type-checks.
- Prerequisite for client wiring: `GET /v1/bridge/queue` (`bridgeQueue` in `ROUTE_PATTERNS`) returns the learner's `BridgeQueueItem` rows for their most recent transition as `{ queue: { items: [{ bridgeItemId, tier, unlockStatus, languageItemId, grammarPatternId, scheduledDayOffset }], dailyBridgeCap } }`. A guest gets `{ queue: null }` (200, no wall); an empty learner gets `items: []`. Read-only; the item ids let the complete route and the per-row Tier 2 badge be wired.
- Client wiring (AC7 follow-up, 2026-12-20): `fetchBridgeQueue` and `completeBridgeItem` in `bridgeService` (the only apiClient caller); `useBridgeQueue` (load state, per-row complete state, 409 `BRIDGE_TIER_LOCKED` mapped to a locked row via `isBridgeTierLocked`); `GapQueue` mounted in wizard step 2 below the residual-by-tier counts (no step-2 placeholder existed, so the counts stay and the queue is added beside them). Each row shows its tier label, unlock status text, the Tier 2 badge on locked rows only, and a "Mark complete" Button. The Daily Bridge Cap tooltip sits in the queue header. Guest renders null; empty renders Empty; loading renders a Skeleton; error renders an Alert with retry.
- Gap in AC7 coverage: no Storybook story for `GapQueue`, and the queue's 8-state set is covered by component and hook tests, not a story. The epic-build rule for a new component asks for a story; it is open, not closed by this change.
- Not done: focus lands on the sr-only step anchor (the PageHeader has no ref API), not the heading element itself; no Storybook story was added for the wizard or the gap queue.
