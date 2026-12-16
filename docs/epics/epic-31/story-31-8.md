---
purpose: "Story 31-8 — gate wizard surface at /learn/tone-gate (moved 29-6) with S-16 typing fix: wizard archetype, 14 registry components, Progress (story folder ProgressBar) + step-position text, DrillRecorderSlot filled with PitchRecorder, RTL/a11y state matrix, moved 30.7 link clauses"
status: planned
last-verified: 2026-12-16
type: story
---

# Story 31-8: Gate Wizard Surface `/learn/tone-gate` (Moved 29-6) + S-16 Typing Fix

**Status:** planned

## Requirement

**As a** learner, **I want** a resumable wizard with one task per step — initials and finals reference,
four tones plus neutral, 20 tone-pair drills — and a clear server-driven result with guidance, **so
that** I can complete the gate in short steps and understand what to review.

Moved from Epic 29 Story 29-6 (2026-12-16); the approved Phase 2 design gate (owner-approved
2026-12-14) is in the Epic 29 `design-spec.md`, confirmed by this pack's Design note (§2); this pack
is the owning record.

### Acceptance criteria

- [ ] Route `/learn/tone-gate`: `learn_tone_gate` in `paths.ts`, route in `LearnRoutes`, page-inventory
      row (`route: "/learn/tone-gate"`, `archetype: wizard`, `mode: focus`, `measure: wizard`); wizard
      archetype, mode focus, measure wizard, one task per step, one primary CTA, resumable.
- [ ] Steps: (1) initials/finals reference, (2) four tones + neutral reference, (3) 20 tone-pair
      drills — the wizard declares the step-3 provider slot (`DrillRecorderSlot` /
      `DrillRecorderSlotProps`; required `recorderSlot` prop, no built-in fallback recorder) and
      `ToneGatePage` fills it with 31-6's `PitchRecorder` (via
      `features/tone-gate/components/PitchRecorderSlot.tsx`), (4) server-driven result/guidance (pass;
      below threshold → retry naming failing pairs; guest 4th attempt → guest 4th-attempt self-check
      guidance rendered as the step-4 `Empty` action slot with the server's next step, 0 scoring
      calls, never a pass/token/queue) — no client pass computation.
- [ ] Only the 14 confirmed registry components (`PageShell`, `PageHeader`, `PageStack`, `Progress`
      (story folder `ProgressBar`), `Box`, `Card`, `Badge`, `Chip`, `Button`, `Icon`, `Spinner`,
      `LoadingScreen`, `ErrorScreen`, `Empty` (story folder `EmptyState`)) — the 14-registry count
      stands — plus 31-6's `PitchRecorder` filled into the step-3 provider slot; `Progress` +
      step-position text (`PageHeader` eyebrow "Step N of 4" + live region); no spine `Stepper`; no
      local component registration; no invented `AudioTransport`/`Waveform`/`ToneContour`;
      shared-component stories only (no page/feature story); the 12 surface states (`default`,
      `hover`, `focus-visible`, `active`, `selected`, `disabled`, `submitting`, `pass`, `fail`,
      `empty`, `error`, `edge`) covered by RTL integration + a11y tests.
- [ ] Gate pass state read from existing `GET /v1/tone-gate/status`; no new route invented; pass CTA
      links to `/learn/goal-router` when `track` is null.
- [ ] A11y WCAG 2.2 AA: live-region step announcement, focus to step heading, position in text,
      colour never the sole signal, 320px reflow, touch targets sized; drill step uses UI-FIX-07
      evaluating spinner + the **504 latency retry fallback** on > 1.5 s / 504
      `SPEECH_API_LATENCY_EXCEEDED` (slot `error` + Retry re-submitting the same take with the same
      idempotency key) — distinct from the guest 4th-attempt self-check guidance.
- [ ] Guest quota exhausted → controls disabled + `Empty` action slot showing the server's next step
      (no `GuestUpsell`; design gate decision 3).
- [ ] **S-16 (from Epic 30):** `GuestGoalChoice.syllabusPreference` narrowed to
      `GoalSyllabusPreference | null`.

### Rules

- **Dependencies:** the slot contract and `PitchRecorder` are fixed in the README Design note
  (§3–§4): 31-6 builds `PitchRecorder`, this story declares the slot and `ToneGatePage` fills it;
  31-2/31-4/31-5 server outcomes (may build against a mocked scoring seam while the Q11 record is
  absent — design gate decision 4, no tone-grading copy until Q11 passes); **Epic 34** owns guest
  quota; **Q11 gate (31-1)** on tone-grading claims.
- `ToneGateWizard` takes `recorderSlot: DrillRecorderSlot` (required, no built-in fallback recorder)
  and never imports `PitchRecorder` directly, so its 12-state RTL matrix runs with a stub slot
  (jsdom has no microphone); one integration test wires the real `PitchRecorder` with mocked
  `getUserMedia`/`AudioContext` behind the slot.
- Router stays unguarded (Q10); no redirect loops; no automatic first-run redirect; no client pass.

## Verification

| Command                                                | Result  |
| ------------------------------------------------------ | ------- |
| `npm run check:registry-stories`                       | not run |
| `npm run check:page-inventory`                         | not run |
| RTL integration + a11y tests for the 12 surface states | not run |
| `npm run typecheck` (S-16 narrowing)                   | not run |
| `npm run design-audit`                                 | not run |

## Status

- Commits: none yet — planned
- Not done / limitations: blocked on 31-6 (`PitchRecorder`) and the 31-2/31-4/31-5 server outcomes; mocked scoring seam until the Q11 record exists; Q11 gate on tone-grading copy
