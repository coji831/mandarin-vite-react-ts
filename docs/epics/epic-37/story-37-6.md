---
purpose: "Story 37-6 — /learn/speaking-prompt: timer, external log, tutor links"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 37-6: /learn/speaking-prompt: timer, external log, tutor links

**Status:** planned

## Requirement

**As a** learner, **I want** a 15-minute unscripted prompt, an external log form and tutor links, **so that** I can hit my speaking minutes.

Archetype `detail` (Focus); the existing `/learn/speaking` page is untouched.

### Acceptance criteria

- [ ] The route is in `paths.ts` and `.github/page-inventory.json`. _Verify: `check:page-inventory`._
- [ ] The timer is timestamp-based, a `role="timer"` text, with a cue through `shared/audio`. _Verify: fake-timer test._
- [ ] The external log form posts a session; a failure shows `role="alert"` and queues. _Verify: MSW test._
- [ ] Tutor links are plain outbound links labelled external, with no tracking parameter. _Verify: test._

### Rules

- Native controls; reduced motion honoured; no focus steal.

## Verification

| Command                        | Result  |
| ------------------------------ | ------- |
| `npm run check:page-inventory` | pending |
| `npm test`                     | pending |

## Status

- Commits: 60
- Not done / limitations: none
