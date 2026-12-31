# Story 55-8: HSK page and resume (frontend)

**Status:** planned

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

| Command                                                               | Result                                 |
| --------------------------------------------------------------------- | -------------------------------------- |
| `npm run check:page-inventory`                                        | <pass, or the key line of the failure> |
| `npm run design-audit:foundation`                                     | <pass, or the key line of the failure> |
| `npm run e2e:screens --workspace=@mandarin/frontend` (with `EPIC=55`) | <pass, or the key line of the failure> |
| `npm run check`                                                       | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
