---
purpose: "Story 37-6 — /learn/speaking-prompt: timer, external log, tutor links"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 37-6: /learn/speaking-prompt: timer, external log, tutor links

**Status:** completed

## Requirement

**As a** learner, **I want** a 15-minute unscripted prompt, an external log form and tutor links, **so that** I can hit my speaking minutes.

Archetype `detail` (Focus); the existing `/learn/speaking` page is untouched.

### Acceptance criteria

- [x] The route is in `paths.ts` and `.github/page-inventory.json`. _Verify: `check:page-inventory`._
- [x] The timer is timestamp-based and a `role="timer"` text. _Verify: fake-timer test._
- [x] Completion plays one generated chime (`public/audio/speaking-chime.wav`) through `shared/audio`; muted or a blocked autoplay is silent and non-fatal, and the `role="status"` message stays the primary signal. _Verify: `useCompletionChime.test.tsx`._
- [x] The external log form posts a session; a failure shows `role="alert"` and queues. _Verify: MSW test._
- [x] Tutor links are plain outbound links labelled external, with no tracking parameter. _Verify: test._

### Rules

- Native controls; reduced motion honoured; no focus steal.

## Verification

| Command                                           | Result                                                        |
| ------------------------------------------------- | ------------------------------------------------------------- |
| `npm run format:check`                            | pass                                                          |
| `npm run lint`                                    | pass (0 errors; 30 pre-existing warnings, none in 37-6 files) |
| `npm run lint:css --workspace=@mandarin/frontend` | pass (0 errors; warnings pre-existing)                        |
| `npm run build`                                   | pass                                                          |
| `npm test`                                        | pass (frontend 17 files / 109 tests)                          |
| `npm run check:module-boundaries`                 | pass                                                          |
| `npm run check:page-inventory`                    | pass (25 entries, new row conforms)                           |
| `useCompletionChime` + surface tests              | pass                                                          |

## Status

- Commits: 603fcc90, 7480e753 (generated completion chime)
- Audio cue: generated chime, 0.64 s (plan said about 0.8 s, not matched), plays once through the shared `AudioManager`; no user-facing mute setting, silent when playback is blocked. Not done / limitations: Spine has no timer component (gap: styled `role="timer"` text). The log contract carries no note or subtype, so the form has minutes only (no note Textarea, no session-type control). An early stop or exit is logged as `external` whole minutes because the server accepts `prompt` only at 15; a reload or close logs the elapsed whole minutes and ends the session (the timer does not resume). Tutor URLs (iTalki, Preply) answered HTTP 200 on 2026-12-19; owner to confirm they are the intended landing pages.
