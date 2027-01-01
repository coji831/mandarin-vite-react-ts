# Story 56-4: Speaking hub (frontend)

**Status:** completed

## Requirement

**As a** learner, **I want** one Speak tab with my week, a prompt, a way to log time and a tutor, **so that** I know
what to do next.

The hub takes `/speak`. Depends on 56-1 and 56-2.

### Acceptance criteria

- [x] Signed in, the hub shows "This week: N of T minutes"; a guest sees device minutes of the current ISO week against
      60, or "No speaking logged yet" (verify: component tests).
- [x] "Log time" opens the sheet with 5; Save logs an `external` session with one `clientLogId` per opening, and the hub
      shows "Saved N minutes".
- [x] The title "Speak" is present in the loading, error and offline states.
- [x] Signed in, the tutor button opens a sheet listing iTalki and Preply, each in a new tab; a guest has no tutor card.

### Screens (UI stories only; omit otherwise)

| Screen        | Frame         | Controls (variant · text → target)                                                                                                  | States                                                | Value sources                                |
| ------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------- |
| `speak`       | `speak`       | secondary · Log time → sheet; primary · Start prompt → `/speak/prompt`; secondary · Open tutor sites (leaves the app) → tutor sheet | loading, error, offline, saved                        | status; first prompt; `SPEAKING_TUTOR_LINKS` |
| `speak-guest` | `speak-guest` | primary · Start prompt → `/speak/prompt`                                                                                            | empty, with minutes; no loading or error (no request) | guest store                                  |
| `speak-log`   | `speak-log`   | Minutes input; primary · Save; Close                                                                                                | invalid, saving, queued, rejected                     | 5 from the prompt's `minutes`                |
| `speak-saved` | `speak-saved` | as `speak`, no tutor card                                                                                                           | status line                                           | the saved minutes                            |

### Rules

- Copy for states with no frame is in the [epic README](README.md#decisions). After "queued", Save stays disabled.
- Settled after the plan audit (2027-01-01):
  - This story builds a new log sheet (`SpeakingLogSheet`) and tutor sheet (`TutorSheet`). They do not use
    `ExternalLogForm` or `TutorLinks`, which 56-5 deletes.
  - The log sheet takes the session type and suggested minutes as inputs (the caller also passes `useLogSpeaking`'s
    `log`). The hub's "Log time" logs `external`; 56-5 opens it with `prompt` after Done.
  - The `speak-later` state belongs to 56-5, carried by router state on `/speak`.
  - This story owns the frame copy "Log speaking", "Suggested from the prompt length. Change it if needed.", "Talk
    with a tutor" and "Saved 5 minutes".
  - A guest with device minutes sees "This week: N of 60 minutes", no "Log time" and no tutor card. A guest makes no
    speaking status or log request.
- The load-error and offline states show the copy and the prompt card only (no week card, no tutor card).
- The prompt card shows the first prompt here; 56-5 adds the next-prompt rule.
- `/speak` moves to archetype `overview` in `.github/page-inventory.json`; update `features/README.md`.
- Screen check: `speak`, `speak-guest`, `speak-log`, `speak-saved` (reached through Done since the review fix); drop `rebuiltIn` and
  `differs` from `speak`.

## Verification

| Command                                                                                    | Result                                            |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| `npm run story:check`                                                                      | passed (1645 affected frontend tests)             |
| `npm run format:check`, `npm run lint`, `lint:css`                                         | passed (0 errors; existing warnings)              |
| `npm run build`                                                                            | passed                                            |
| `npm run check`                                                                            | passed after updating the spine canary counts     |
| `check:registry-stories`, `module-boundaries`, `page-inventory`, `design-audit:foundation` | passed                                            |
| `vitest --project=storybook SpeakHubView SpeakingLogSheet`                                 | 11 passed                                         |
| `npm run e2e:screens --workspace=@mandarin/frontend`                                       | passed, default `EPIC` (the four rows at 3 sizes) |
| `npm run smoke`                                                                            | passed (cold and warm)                            |

## Status

- Commits: one story commit
- Landed: the hub at `/speak` (`overview`), `SpeakingLogSheet`, `TutorSheet`, guest minutes filtered to the current ISO
  week, and the four screen rows.
- Screen check changes, for review: (1) a heading's words are no longer compared with a button for equal width
  (`e2e/layout.mjs`; "Speak" and "Menu" match only by chance in the frame); (2) under a sheet, "Menu" counts only when
  it can be hit, as the tabs already do (`e2e/screens.e2e.mjs`).
- Not done / limitations: the frames against the real app with an account are checked at epic close. `EPIC=56` is not
  runnable until 56-7 removes the `today-everyday` entry. The epic 31 surface is no longer mounted on any route
  (`?format=` is ignored). For 56-5: after Done the hub takes the finished prompt from router state and opens the log
  sheet itself, so the "Saved N minutes" line stays hub state.
- The hub also owns the log sheet after Done (56-5): it opens on arrival as a `prompt` session. Closing or saving that
  sheet puts focus on "Start prompt".
- Fixed after the code review: a refusal not worth retrying (an admin's 403) now reads as rejected, not as queued; a
  log replay stops when the account changes; a Save answered with an expired session (401, or 403 `INVALID_TOKEN`) keeps the
  minutes in the queue, sent after sign-in; `TutorSheet` has a story and a registry entry; the barrel no longer exports
  `useLogSpeaking` or `SpeakingLogSheet`.
- Known limitation: if the session is already dead at Done, the app signs the learner out first, so Save takes the guest
  path. The minutes stay in `sessionStorage` and are not sent after sign-in. Carried to epic 57.
