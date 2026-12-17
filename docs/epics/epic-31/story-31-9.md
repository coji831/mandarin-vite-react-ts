---
purpose: "Story 31-9 — post-gate router link edit (moved Epic 30 Story 30.7 link clause): GoalRouterWizard links to /learn/tone-gate when unpassed; link-only, no guard, no redirect loops"
status: completed
last-verified: 2026-12-16
type: story
---

# Story 31-9: Post-Gate Router Link Edit (Moved 30.7 Link Clause)

**Status:** completed

## Requirement

**As a** learner, **I want** the goal router to link to the tone gate when my gate is unpassed, **so
that** I know where I am in the gate → router → loops order without the router being locked.

Moved from Epic 30 Story 30.7's link clauses (recorded 2026-12-15; owner-approved Q10 option C1 —
UX sequencing only).

### Acceptance criteria

- [x] The shipped Epic 30 router surface (`/learn/goal-router`, `GoalRouterWizard` / commit area) links
      to `/learn/tone-gate` when the gate is unpassed, reading existing `GET /v1/tone-gate/status`; no
      new route.
- [x] **Link-only edit:** the router is not guarded and does not redirect on `toneGatePassed`;
      `RequireToneGateGuard` stays on Epics 35/38 study queues only.
- [x] No redirect loops and no automatic first-run redirect added to login/register.
- [x] RTL navigation test: router → gate link when unpassed; passed state behaves per status; guest and
      registered covered; the M1 test assertion that the router renders no `/learn/tone-gate` link is
      updated with the link edit.

### Rules

- **Dependency:** blocked until 31-8 lands the `/learn/tone-gate` route and `paths.ts` constant; the
  gate pass CTA → `/learn/goal-router` when `track` is null lives in 31-8.
- **Dependencies:** no quota dependency; no Q11 dependency for the link (status endpoint exists).
- Sequencing, not authorization — the router is never guarded.

## Verification

| Command                                                                                                              | Result                                                                                                                                                                                                |
| -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RTL navigation tests: router ↔ gate link; no guard; no redirect loops (targeted `goal-router tone-gate LearnRoutes`) | PASS — 11 test files, 65 tests; full matching run incl. `pages.a11y`: 18 files, 120 tests (guest/registered unpassed link, passed no link, status-failure no link + wizard usable, hook + copy tests) |
| `npm run check:page-inventory`                                                                                       | PASS — 22 entries (20 conforms, 2 pre-existing diverges)                                                                                                                                              |
| `npm run check:registry-stories`                                                                                     | PASS — 40 shared components (no new component/story)                                                                                                                                                  |
| `npm run check:doc-links`                                                                                            | PASS — 127 current · 127 baseline · 0 new · 0 stale                                                                                                                                                   |
| `npm run check:module-boundaries`                                                                                    | PASS — shared never imports features; naming guard clean                                                                                                                                              |
| `npm run check:closure`                                                                                              | PASS — 0 dangling, 0 cycles                                                                                                                                                                           |
| `npm run lint --workspace=@mandarin/frontend`                                                                        | PASS — 0 errors, 29 pre-existing warnings (0 in touched files)                                                                                                                                        |
| `npx tsc -b apps/frontend`                                                                                           | PASS — exit 0                                                                                                                                                                                         |
| `npm test --workspace=@mandarin/frontend -- goal-router tone-gate LearnRoutes`                                       | PASS — 11 test files, 65 tests                                                                                                                                                                        |
| `npm run design:lint`                                                                                                | PASS — 0 errors, 0 warnings, 0 infos                                                                                                                                                                  |
| `npm run design-audit:foundation`                                                                                    | PASS — 0 page-anatomy / mode-chrome / session findings                                                                                                                                                |
| `npm run design-audit` (full)                                                                                        | 271 errors / 394 warnings / 665 findings — equals the pinned 31-6 floor; 0 findings in touched files                                                                                                  |
| `npm run format:check:changed`                                                                                       | PASS — 9 changed files, all formatted                                                                                                                                                                 |

## Status

- Commits: pending — governor commits
- Not done / limitations: link-only edit (no guard, no redirect, no new route); the router surface reads `GET /v1/tone-gate/status` once on mount through `useToneGateLink` → `getToneGateStatus` (tone-gate barrel), showing the `Take the tone gate` link to `/learn/tone-gate` only when the server reports `passed: false`; a failed status read is treated as unknown — no link, no error UI, wizard flow untouched
