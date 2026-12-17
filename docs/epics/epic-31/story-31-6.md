---
purpose: "Story 31-6 — registered recording/pitch-overlay component `PitchRecorder`: spec-first registry entry, shared-component story, closed state set, pitch-contour-first, client F0 + ephemeral audio, filled into gate step 3 via DrillRecorderSlot"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 31-6: Registered Recording/Pitch-Overlay Component (`PitchRecorder`)

**Status:** completed

## Requirement

**As a** learner, **I want** a recording control with a live pitch contour (F0 overlay) and playback,
**so that** I get pitch-contour-first feedback on my tones and the gate wizard can compose the same
component through its provider slot.

Obligation from Epic 29: spine-react 0.10.0 exports no `AudioTransport`/`Waveform`/`ToneContour`, and
no registered recording/mic/waveform/pitch component exists in `.github/component-registry.json`.
The design note (README Design note §3–§4; design gate decisions adopted 2026-12-16) fixes the name
`PitchRecorder`, its prop API, its closed state set and the slot contract.

### Acceptance criteria

- [x] A **registered `PitchRecorder`** shared component lands spec-first: registry row in
      `.github/component-registry.json` (name `PitchRecorder`, `importPath: "shared/components"`,
      `storyFile`, closed state set; no `props` block) + shared-component story titled
      `Shared/PitchRecorder`; located at `apps/frontend/src/shared/components/PitchRecorder/`
      (`PitchRecorder.tsx`, `.css`, `.stories.tsx`) and exported from `src/shared/components/index.tsx`
      (local barrel only, no spine re-export); no page/feature story, no local component registration.
- [x] **Pitch-contour-first (A36):** visual F0 overlay is the primary feedback — target contour
      **dashed** in `--ink-2`, learner contour **solid** in `--accent-ink`, grid/axis
      `--md-tone-contour-bg`/`--md-tone-contour-axis`; per-syllable verdict = `Icon` check/cross +
      `--color-success`/`--color-error` + **text label** (never colour alone); a text legend and the
      server `summary` carry the same information as the `aria-hidden` SVG; no new token, no
      `--md-tone-1..5` decoration.
- [x] **Capture + ephemeral audio (F-02):** mic capture via WebAudio, client F0 extraction (YIN) and
      take playback live in the `usePitchCapture` hook (`apps/frontend/src/shared/hooks/usePitchCapture.ts`,
      unit/RTL tested, not storied); the component emits the take (`PitchTake`: `takeId`, ephemeral
      `audio`, `f0` samples, `durationMs`) via `onTake`; raw audio is discarded on stop / discard /
      unmount after scoring — no storage/cache/object; no score or pass computed in the component.
- [x] **Closed registry state set (exact):** `default`, `disabled`, `loading`, `empty`, `error`,
      `edge` → story exports `Default`, `Disabled`, `Loading`, `Empty`, `Error`, `Edge`; `hover`,
      `focus-visible` (≥2px / 3:1 ring) and `active` (recording) are **designed interaction states**
      (component CSS + story markup), never registry `storybook.states` (would fail
      `check:registry-stories`). Every state renders from props (`target`, `take`, `verdict`,
      `evaluating`, `error`, `disabled`) — no mic, WebAudio, fetch, router or store in a story.
- [x] **Prop API:** `PitchRecorderProps` matches README Design note §3 (`target`, `prompt`, `take`,
      `evaluating`, `verdict`, `error`, `disabled`, `onTake`, `onRetry`, `onDiscard`) with
      `PitchContourPoint`, `PitchSample`, `PitchVerdict`, `PitchTake`, `PitchRecorderError`; error
      codes include `MIC_PERMISSION_DENIED`, `MIC_UNAVAILABLE`, `SPEECH_API_LATENCY_EXCEEDED` (504
      retry fallback), `SCORER_UNAVAILABLE`, `NETWORK`.
- [x] **Provider slot:** the gate wizard (31-8) declares the step-3 slot (`DrillRecorderSlot` /
      `DrillRecorderSlotProps`); the route container (`ToneGatePage`) fills it with `PitchRecorder`
      through a thin adapter (`features/tone-gate/components/PitchRecorderSlot.tsx`) — `PitchRecorder`
      itself is a plain registered component with the prop API above.
- [x] **Barrel + doc-count consequence:** adding the export to
      `apps/frontend/src/shared/components/index.tsx` changes the `docs/guides/design/spine-usage.md`
      canary line (local exports count, registry entries count and the spine-import file count if
      `PitchRecorder` imports spine directly); `npm run check:doc-links` re-derives it, so it must be
      updated in the same commit. Add the `mic` icon (and `alert`, if used) to `ICON_MAP` in
      `apps/frontend/src/shared/components/Icon/Icon.tsx` — not a new component; no inline Lucide/SVG,
      no emoji.
- [x] **Not invented / not promoted:** no `AudioTransport`/`Waveform`/`ToneContour` (absent from
      spine-react 0.10.0); no spine promotion; local unregistered `ToneContourCard`/`TonePairDrills`/
      `BlueprintStepper` are not promoted or composed; no new token.
- [x] **A11y + edge:** `:focus-visible` ring (`--focus-ring`), `--size-touch` targets, a
      `@media (forced-colors: active)` block for the custom-drawn contour (dash pattern preserved,
      legend kept), reduced-motion (static contour; motion only from `--transition-*`), 320px reflow,
      autoplay blocked (explicit play), keyboard operable, native `Button` controls.
- [x] A36 "#10 dense-data spec" premise conflict recorded (spec retired 2026-10-31; live bullet only
      at `uiux-fundamentals.md:35,41`; owner adopted Option A 2026-12-16 — deferred to epics 36/37);
      no spec invented.

### Rules

- **Q11 gate (31-1):** the component may be built and storied against a **mocked scoring seam** while
  the Q11 record is absent, but tone-grading copy/claims wait for the Q11 pass record (design gate
  decision 4).
- No audio persistence (no object, blob, cache); no client pass/score computation; verdict text is
  server-owned.
- The only story is `PitchRecorder.stories.tsx` (props only) — no page or feature story.
- **Quota:** the guest attempt budget is 31's own — 31-5; the component shows state only.

## Verification

| Command                                                                                       | Result                                                                                                                                                                                                                 |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check:registry-stories`                                                              | PASS — 47 components (40 shared family); `PitchRecorder` passes with `default, disabled, loading, empty, error, edge`                                                                                                  |
| `npm run check:page-inventory`                                                                | PASS — 23 entries (21 conforms, 2 pre-existing diverges)                                                                                                                                                               |
| `npm run check:doc-links` (spine-usage canary after barrel/registry)                          | PASS — spine canary matches: 133 files import `@coji831/spine-react` directly · 24 local exports · 47 registry entries; 127 current · 127 baseline · 0 new · 0 stale                                                   |
| `npx tsc -b apps/frontend`                                                                    | PASS — exit 0 (app, test, stories)                                                                                                                                                                                     |
| `npm run lint --workspace=@mandarin/frontend`                                                 | PASS — 0 errors, 30 warnings (all pre-existing; none in touched files)                                                                                                                                                 |
| `npm test --workspace=@mandarin/frontend -- PitchRecorder usePitchCapture tone-gate speaking` | PASS — 9 test files, 94 tests (package script `--changed`); full matching filter from `apps/frontend` (`npx vitest run --project='!storybook' PitchRecorder usePitchCapture tone-gate speaking`) → 12 files, 116 tests |
| `npx vitest run --project='!storybook' PitchRecorder usePitchCapture` (from `apps/frontend`)  | PASS — 3 files, 34 tests (incl. the new rapid double-Stop async-gap test and start-stops-playback test)                                                                                                                |
| `npm run check:closure`                                                                       | PASS — 0 genuinely dangling, 0 cycles, 2 pre-existing resolved-by-fallback                                                                                                                                             |
| `npm run design:lint`                                                                         | PASS — 0 errors, 0 warnings, 0 infos                                                                                                                                                                                   |
| `npm run design-audit:foundation`                                                             | PASS — 0 page-anatomy / mode-chrome / session findings; spine's full audit reported 271 errors / 394 warnings / 665 findings (pinned floor, untouched)                                                                 |
| `npm run format:check:changed`                                                                | PASS — all changed files formatted                                                                                                                                                                                     |

## Status

- Commits: pending — governor commits
- Review fixes (2026-12-17, Code Reviewer findings):
  - **[High] rapid double-Stop emitted two takes** — `usePitchCapture.stop()` now flips a synchronous `stoppingRef` guard on the first call, `finish()` is single-emit (`finished` guard + `recorder.onstop = null` + generation check), and a repeat Stop before the async `stop` event is a no-op. Test reproduces the async gap (deferred `onstop`) and asserts `onTake` fires exactly once with one `takeId`.
  - **[Medium] take playback survived discard/re-record** — `usePitchCapture.start()` stops any take playback first; `PitchRecorder` stops playback when the `take` prop is cleared/replaced and before `handleRecord` starts a new recording (`start()` is also wired to `onDiscard`). Tests cover start-stops-playback (hook) and record-again / cleared-take (component).
- Not done / limitations: Q11 gate on tone-grading copy; mocked scoring seam until the Q11 record exists; the `DrillRecorderSlot` / `PitchRecorderSlot` adapter lands with Story 31-8; full `design-audit` stays red on the pinned pre-existing debt floor (untouched by this story)
