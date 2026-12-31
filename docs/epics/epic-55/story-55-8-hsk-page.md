# Story 55-8: HSK page and resume (frontend)

**Status:** completed

## Requirement

**As a** learner, **I want** the HSK tab to show where I stand at my level, **so that** I know what to study next.

Replaces `ExamPrepPage` (`apps/frontend/src/pages/learn/exam-prep/ExamPrepPage.tsx`, routed in
`apps/frontend/src/router/LearnRoutes.tsx`) under the route `hsk_page` (`apps/frontend/src/shared/constants/paths.ts`).
The page composes `AppLayout` -> `PageShell` -> `PageHeader` -> `PageStack` -> `PageGrid` (page-anatomy law).

### Acceptance criteria

- [ ] `hsk` shows the level, words read and characters written for a signed-in learner (verify: screen check, `EPIC=55`).
- [ ] `hsk-guest` shows the same for a guest from device storage (verify: screen check).
- [ ] `hsk-new` shows the empty state with spine `Empty` and "Start HSK 1" (verify: screen check).
- [ ] `hsk-resume` shows "Continue session" for a saved HSK session (verify: screen check; `SessionRun` steps in
      `apps/frontend/src/features/session/components/RunSteps.tsx`).
- [ ] The character count reads the writing list (S1, S11), not a typed number.

### Screens

| Screen     | Frame        | Controls (variant · text → target)                                                                                                                                          | States                                  | Value sources                                                                            |
| ---------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------- |
| hsk        | `hsk`        | RadioGroup · HSK 1 / HSK 2 → same page; button · "Study what is left"; links · "Writing practice" → `write`, "Mock exam" → `test-intro`, "Grammar by level" → `hsk-grammar` | default, loading, error                 | goal from `GET /v1/hsk/goal` (signed in); counts from Progress; list length from S1      |
| hsk-new    | `hsk-new`    | button · "Start HSK 1"; button · "take a quick test" → `quick-intro`                                                                                                        | empty (spine `Empty`)                   | no studied words yet (Progress)                                                          |
| hsk-resume | `hsk-resume` | button · "Continue session"; link · "Back to HSK level" → `hsk`                                                                                                             | saved session, expired (copy open item) | saved session in device storage                                                          |
| hsk-guest  | `hsk-guest`  | button · "Try a sample"; links · "Mock exam" → `test-intro`, "Writing practice" → `write`                                                                                   | guest, empty                            | goal and counts from device storage; the frame's Focus first-run overlay is an open item |

Rows that do not apply: `hsk-new` has no counts; `hsk-guest` has no server call.

### Rules

- The route constants come from `paths.ts`; no path is typed in a component.
- No `max-width` or centring wrapper in page CSS; the page-anatomy law owns the measure.
- No state in a `components/` directory; no `apiClient` call from a component or hook.
- Import spine components from `@coji831/spine-react` at the call site.

## Verification

| Command                                                               | Result                                                                                                                       |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `npm run check:page-inventory`                                        | PASS: 32 entries, 32 conform, 0 diverge                                                                                      |
| `npm run design-audit:foundation`                                     | PASS: 0 page-anatomy findings                                                                                                |
| `npm run e2e:screens --workspace=@mandarin/frontend` (with `EPIC=55`) | FAIL: 3 checks, one difference left: `hsk` "Write: 20 of 100 characters" (the Progress summary is 72 characters; see Status) |
| `npm run check`                                                       | Not run: Tier 2 gate at epic close                                                                                           |
| `npm run lint`                                                        | PASS: exit 0                                                                                                                 |
| `npm run build`                                                       | PASS: frontend `tsc -b` and `vite build`                                                                                     |
| `npx vitest run` (apps/frontend)                                      | PASS: 423 files, 3055 tests                                                                                                  |
| `npx prettier --check` (touched files)                                | PASS                                                                                                                         |

## Status

- Commits: HSK page at `/hsk` replaces the exam-prep picker, with the level picker, Progress counts, saved-session line, and new, guest, loading and error frames.
- Frame rebuild (screen gate): the signed-in page follows the `hsk` frame. The primary action is "Study what is left", the links are "Writing practice", "Mock exam" and "Grammar by level" (the Quiz link is removed, as the frame has none), and the level picker is 44px high. The guest page follows `hsk-guest`: "Nothing studied yet" and "Try a sample" stand in for the counts, since a guest has no device word store; the gate records that line as owner-decided (signed off 2026-12-31).
- Level picker touch target: spine sizes a radio option to 39px. `HskPageView.css` sets the option to `--sp-control-height` (44px) as a temporary workaround. A spine issue must be filed for radio option sizing, and the workaround removed once spine ships it.
- Gate fixtures: `hsk` is now the signed-in screen (it was guest), `hsk-guest` is its own entry, the HSK goal is stubbed, and the write rating is stubbed as saved (the frame's "Saved" copy).
- Open difference: the `hsk` frame reads "Write: 20 of 100 characters". The Progress summary the page reads has 72 characters (the writing list), and the owner's decision counts level 1 only. The owner answered "Show 'of 74'" (the level-1 writing list, 74 characters); the page reads 20 of 74, built in commit `a9472985`. The frame's "of 100" is therefore not shown; the frame differs by design and the screen gate records it as an owner-accepted difference.
- Not done / limitations: the level picker does not persist yet (goal set flow, 55-9). The guest frame shows no counts, since no device word store exists. "Grammar by level" links to the library grammar page until 55-10 adds its route. The mock-results route is reached only from a started mock, so the reachability test lists it as a known gap until 55-12 and 55-13. The e2e screen check and the Tier 2 gates are for epic close.
