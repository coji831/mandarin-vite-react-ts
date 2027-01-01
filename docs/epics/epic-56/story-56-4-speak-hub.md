# Story 56-4: Speaking hub (frontend)

**Status:** planned

## Requirement

**As a** learner, **I want** one Speak tab with my week, a prompt, a way to log time and a tutor, **so that** I know
what to do next.

The hub takes `/speak`. Depends on 56-1 and 56-2.

### Acceptance criteria

- [ ] Signed in, the hub shows "This week: N of T minutes"; a guest sees device minutes of the current ISO week against
      60, or "No speaking logged yet" (verify: component tests).
- [ ] "Log time" opens the sheet with 5; Save logs an `external` session with one `clientLogId` per opening, and the hub
      shows "Saved N minutes".
- [ ] The title "Speak" is present in the loading, error and offline states.
- [ ] Signed in, the tutor button opens a sheet listing iTalki and Preply, each in a new tab; a guest has no tutor card.

### Screens (UI stories only; omit otherwise)

| Screen        | Frame         | Controls (variant · text → target)                                                                                                  | States                                                | Value sources                                |
| ------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------- |
| `speak`       | `speak`       | secondary · Log time → sheet; primary · Start prompt → `/speak/prompt`; secondary · Open tutor sites (leaves the app) → tutor sheet | loading, error, offline, saved                        | status; first prompt; `SPEAKING_TUTOR_LINKS` |
| `speak-guest` | `speak-guest` | primary · Start prompt → `/speak/prompt`                                                                                            | empty, with minutes; no loading or error (no request) | guest store                                  |
| `speak-log`   | `speak-log`   | Minutes input; primary · Save; Close                                                                                                | invalid, saving, queued, rejected                     | 5 from the prompt's `minutes`                |
| `speak-saved` | `speak-saved` | as `speak`, no tutor card                                                                                                           | status line                                           | the saved minutes                            |

### Rules

- Copy for states with no frame is in the [epic README](README.md#decisions). After "queued", Save stays disabled.
- The prompt card shows the first prompt here; 56-5 adds the next-prompt rule.
- `/speak` moves to archetype `overview` in `.github/page-inventory.json`; update `features/README.md`.
- Screen check: `speak`, `speak-guest`, `speak-log`, `speak-saved` (reached through Log time); drop `rebuiltIn` and
  `differs` from `speak`.

## Verification

| Command                                              | Result  |
| ---------------------------------------------------- | ------- |
| `npm test`                                           | not run |
| `npm run e2e:screens --workspace=@mandarin/frontend` | not run |

## Status

- Commits: none yet
- Not done / limitations: none yet
