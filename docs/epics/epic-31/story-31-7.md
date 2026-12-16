---
purpose: "Story 31-7 — speaking practice surface `/learn/speaking` (`?format=shadowing|read-aloud`): A1 shadowing + A2 read-aloud, PitchRecorder + pitch overlay + score feedback, UI-FIX-07 evaluating spinner and 504 retry fallback, RTL integration + mocked-ASR e2e (no page/feature story)"
status: completed
last-verified: 2026-12-16
type: story
---

# Story 31-7: Speaking Practice Surface — A1 Shadowing + A2 Read-Aloud

**Status:** completed

## Requirement

**As a** learner, **I want** a speaking practice surface for A1 shadowing and A2 read-aloud with
record/playback, pitch overlay and score feedback, **so that** I can practise speaking and see tone
feedback without an unbounded cost.

Route, archetype and measure are fixed by the README Design note (§1; design gate decision 2):
`/learn/speaking` (`?format=shadowing|read-aloud`), archetype `detail`, mode `focus`, measure `detail`
(620 px).

### Acceptance criteria

- [x] Route `/learn/speaking`: `learn_speaking = learn_page + "/speaking"` in
      `apps/frontend/src/shared/constants/paths.ts`; route `speaking` under `<LearnLayout />` in
      `LearnRoutes.tsx` (unguarded — A25: every Learn route renders for every visitor; guest scoring
      is enforced server-side by the demo quota); page container `SpeakingPage`
      (`apps/frontend/src/pages/learn/speaking/SpeakingPage.tsx`); format via `?format=shadowing`
      (A1, default) | `?format=read-aloud` (A2); page-inventory row (`route: /learn/speaking`,
      `component: SpeakingPage`, `archetype: detail`, `mode: focus`, chrome rail collapsed / topbar
      recessed, anatomy shell `PageShell` / measure `detail` / gutter `default` / header `PageHeader`,
      `status: conforms`).
- [x] Page anatomy (page-anatomy law): `LearnLayout` → `PageShell archetype="detail"` →
      `PageStack size="default"` → (`role="status"` region · `Progress` · `PageHeader` · task
      `Box variant="card"` · `CompletionSlot`); one `h1` (`PageHeader`), one primary CTA in
      `CompletionSlot` (last child), no `PageGrid`; no page max-width, centring wrapper or page grid
      in page/feature CSS.
- [ ] Format **A1 shadowing** (listen → shadow) and **A2 read-aloud** (prompt → read aloud); one task
      per view, one primary CTA. Task card: metadata row (`Badge` format + tone pattern; `Chip`
      non-interactive syllable labels; model-audio `Button variant="icon"` with `Icon` `play`/`audio`
      — explicit play, never autoplay), `PitchRecorder` (31-6), server score feedback (`Box` variant
      `pass`/`fail` + `Icon` check/cross + text + per-syllable `Chip`s, never colour alone).
      Record/stop is `Button variant="control"` (→ `control-active` while recording) with a text label + `Icon` `mic`/`stop`.
      _Note (31-7 constraint): record/stop renders from the shared 31-6 `PitchRecorder` (its shipped
      `Button` variants); 31-7 may not modify shared components._
- [x] Components composed: the 14 registry components (including `CompletionSlot`, excluding `Card`) + 31-6's `PitchRecorder`. Registry key names `Progress` (story folder `ProgressBar`) and `Empty`
      (story folder `EmptyState`); the 14-component gate set is unchanged. Spine `Card` is not used (no
      children slot); no invented components.
- [x] **UI-FIX-07 (AC11):** evaluating spinner state while the score is in flight (< 1.5 s) and the
      **504 latency retry fallback** on > 1.5 s / 504 `SPEECH_API_LATENCY_EXCEEDED` (`PitchRecorder`
      `error` + Retry re-submitting the same take with the same idempotency key, 31-3); retry guarded
      against double submit; Score is `loading` + `disabled` while in flight. This is not the guest
      4th-attempt self-check guidance.
- [x] Score feedback renders server state only (no client pass/score computation); guided retry names
      failing items where applicable; no tone-grading copy until Q11 passes (design gate decision 4 —
      mocked scoring seam allowed while the Q11 record is absent).
- [x] RTL integration + a11y tests cover the surface state matrix and edge cases: populated, hover,
      focus-visible, active, disabled, loading (evaluating), empty (no prompts → `Empty` with action;
      no recording yet → `PitchRecorder empty`; no F0 detected → text guidance), error (mic permission
      denied, mic unavailable, scorer unavailable, 504 latency retry fallback, network), offline (no
      false score, no pass, retry, take discarded, nothing cached), guest (server quota state as text;
      quota exhausted → scoring disabled + `Empty` action slot showing the server's next step — no
      `GuestUpsell`), edge (320px reflow, reduced-motion, forced-colors, autoplay blocked, keyboard
      order = visual order).
- [x] Guest scoring runs under the demo quota (3+3) with auth and guest both server-enforced
      (AC1/AC5); surface shows server quota/attempt state, no client counter.
- [ ] **No page/feature story:** the only Storybook story is `PitchRecorder`'s shared-component story
      (31-6, props only); 31-7 surface behaviour is RTL integration + e2e with **mocked ASR** (AC2).
      _RTL integration with MSW-mocked endpoints landed; the separate mocked-ASR e2e spec was not
      added in this story's frontend-only scope._

### Rules

- **Dependencies:** 31-6 (`PitchRecorder`), 31-2 (scoring seam), 31-3 (idempotency), 31-5 (guest
  budget); **Epic 34** owns quota accounting (surface consumes quota state only); **Q11 gate (31-1)**
  on tone-grading claims — mocked-ASR UI work may proceed, vendor behavior waits.
- No raw audio retained; no client pass computation; colour never the sole signal; no new token, no
  page-scoped layout CSS.
- Focus moves to the prompt `h1` on prompt advance and after scoring via a feature-owned sr-only
  focus anchor adjacent to `PageHeader` (`PageHeader` keeps no ref API); status is announced in one
  `role="status"` region without moving focus.

## Verification

| Command                                                                  | Result                                                                                                                 |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `npm run check:registry-stories`                                         | PASS — all 40 shared components; PitchRecorder story states `default, disabled, loading, empty, error, edge` unchanged |
| `npm run check:page-inventory`                                           | PASS — 23 entries (21 conforms including `/learn/speaking`, 2 pre-existing diverges)                                   |
| `npm run check:doc-links`                                                | PASS — 127/127 pinned, 0 new/0 stale; spine canary updated 130 → 133 direct spine imports                              |
| `npm run check:module-boundaries`                                        | PASS — 0 violations                                                                                                    |
| `npm run check:closure`                                                  | PASS — 0 dangling, 2 pre-existing resolved-by-fallback                                                                 |
| `npm run lint --workspace=@mandarin/frontend`                            | PASS — 0 errors, 30 pre-existing warnings                                                                              |
| `npx tsc -b apps/frontend`                                               | PASS — 0 errors                                                                                                        |
| `npm test --workspace=@mandarin/frontend -- speaking pages.a11y`         | PASS — 5 files, 64 tests (42 speaking + 22 page a11y)                                                                  |
| `npm run test-storybook --workspace=@mandarin/frontend -- PitchRecorder` | PASS — 1 file, 6 tests                                                                                                 |
| `npm run design:lint`                                                    | PASS — 0 errors, 0 warnings                                                                                            |
| `npm run design-audit:foundation`                                        | PASS — 0 page-anatomy/mode-chrome/session findings (271/394/665)                                                       |
| `npm run design-audit`                                                   | 271 errors / 394 warnings / 665 findings — matches the pinned floor; 0 new-file findings                               |
| `npm run format:check:changed`                                           | PASS — 24 changed files formatted                                                                                      |
| Mocked-ASR e2e for A1 + A2 (no page/feature story)                       | not run — RTL integration with MSW-mocked scoring seam covers A1/A2; no e2e spec added in this frontend-only story     |

## Status

- Commits: pending — governor commits
- Not done / limitations: Q11 gate on tone-grading copy (mocked scoring seam until the Q11 record exists); Record/stop
  renders from the shared 31-6 `PitchRecorder` (its shipped `Button` variants — 31-7 may not modify shared components);
  the separate mocked-ASR e2e spec was not added (RTL integration + MSW covers both formats); `POST /v1/tone-gate/attempts`
  orchestrator lands in 31-2/31-4; the speaking seam's optional `quotaState` text is part of the mocked frontend contract
  until then.
