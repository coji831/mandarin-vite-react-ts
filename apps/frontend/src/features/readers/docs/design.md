---
purpose: Design spec for graded readers — passage library, sentence-by-sentence reading, per-sentence audio, progress autosave
status: active
last-verified: 2026-10-29
type: design
---

# Feature: Readers — Design Spec

**Last Updated:** 2026-10-29
**Status:** Delivered (Epic 21 — Graded Readers MVP) · Phase D1 audio migrated to the shared `AudioManager` · reading is a route (`/learn/readers/:passageId`) on the paper register with a real completion CTA

---

## Overview

The readers feature delivers the learner-facing graded reading experience: browse AI-generated passages by HSK level, read sentence-by-sentence with inline word lookup, play per-sentence audio, and auto-save reading progress (position, completion, bookmarks). It is the frontend half of the graded-readers pipeline (backend module `modules/readers/`).

The feature folder is `features/readers/` (not `graded-readers`).

## Layout & Routes

| Route                       | Component (page container)            | Purpose                                                |
| --------------------------- | ------------------------------------- | ------------------------------------------------------ |
| `/learn/readers`            | `pages/learn/readers/ReadersPage.tsx` | Library view (list archetype)                          |
| `/learn/readers/:passageId` | `pages/learn/readers/ReadersPage.tsx` | One reading session (detail archetype, paper register) |

`ReadersPage` has **no phase gate** (never called `usePhaseGate`): `/learn/readers` renders for every visitor, including a Phase-1 guest — phase is sequencing metadata only. Guests can browse the 6 demo passages read-only (no generate / sessions / bookmarks).

## Components

| Component           | Source                             | Notes                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ReaderLibrary`     | `components/ReaderLibrary.tsx`     | HSK filter pills + passage card grid (3/2/1-col responsive); loading/error/empty/filtered-empty states                                                                                                                                                                                                                                                                            |
| `PassageCard`       | `components/PassageCard.tsx`       | HSK badge, title, word count, bookmark toggle, completion checkmark (no known-word percentage — `knownWordRatio` is a stored constant, not a measurement)                                                                                                                                                                                                                         |
| `ReadingView`       | `components/ReadingView.tsx`       | Sentence-by-sentence layout; integrates `AudioControlBar` + `SentenceDisplay`; drives `useAutoSaveProgress`; observes reading POSITION against the viewport and reveals `Finish reading` only at the last sentence                                                                                                                                                                |
| `SentenceDisplay`   | `components/SentenceDisplay.tsx`   | Per-sentence row (highlighted text + pinyin); per-sentence play button (shared `Icon`) routes `play(index, "single")` through the shared AudioManager; active highlight from the shared `audioStore`                                                                                                                                                                              |
| `WordPopover`       | `components/WordPopover.tsx`       | Glance-tier word reveal: pinyin with tone numbers, gloss and TTS replay from `useWordLookup`; one-tap Save through `useSaveWord` (`POST /v1/readers/words/:wordId/save`, no body; `saveDimension` from the lookup only enables Save; guest sees sign-in prompt; 401 shows a sign-in link); `View Details` opens the LexicalHub; audio pauses while open                           |
| `ReaderCoachmark`   | `components/ReaderCoachmark.tsx`   | First-visit tip "Tap any character for Pinyin & audio" above the first sentence; dismissal persisted via `readingStore` (Story 39-5)                                                                                                                                                                                                                                              |
| `ImeDrill`          | `components/ImeDrill.tsx`          | Pinyin-IME drill on the Fast Casual track (Epic 40 / Story 40-7). Container over `useImeDrill`, rendering the presentational `ImeDrillView` (Storybook surface): Pinyin prompt, `Chip` candidates from the character's homophones, each pick checked by `POST /v1/study/typing/verify`; text feedback in a live region                                                            |
| `PivotReadiness`    | `components/PivotReadiness.tsx`    | Readiness diagnostic on `/learn/foundations/reference` (Epic 40 / Story 40-7). Container over `usePivotStatus`, rendering the presentational `PivotReadinessView` (Storybook surface). One sentence from pivot-status, Empty when the ratio is null, never a score. A failed refresh shows the last known status with a neutral notice; only a browser-offline state says offline |
| `PivotPreviewPanel` | `components/PivotPreviewPanel.tsx` | One-time clean-hanzi preview on the reading route (Epic 40 / Story 40-6): confirm (`Switch to clean hànzi`), dismiss (`Not yet`, writes nothing), status-load error with retry, and acknowledge-error with retry. Presentational, props only                                                                                                                                      |
| `usePivotStatus`    | `hooks/usePivotStatus.ts`          | Pivot status from `GET /v1/progression/pivot-status` (Epic 40 / Story 40-6). States `idle`/`loading`/`ready`/`error`; only `ready` reports `pivoted` or the preview. Acknowledgment is a POST followed by a status refresh; a failed acknowledgment is `acknowledgeFailed`, separate from the status state                                                                        |
| `useImeDrill`       | `hooks/useImeDrill.ts`             | State for `ImeDrill` (Epic 40 / Story 40-7): loads homophones, builds the drill with the pure helpers in `utils/imeDrill.ts`, checks a pick with the server only (`is_correct` is never decided client-side); `outcome` is `idle`/`correct`/`wrong`/`error`                                                                                                                       |
| `AudioControlBar`   | `components/AudioControlBar/`      | Play/pause, speed (0.75x/1x/1.25x), progress indicator; reads the SHARED presentational `audioStore` snapshot directly                                                                                                                                                                                                                                                            |

## Audio Flow (shared AudioManager + Behavior Contract)

TTS is **on-demand**, not batch pre-generated (Tier-1 GCS batch pre-gen is NOT implemented). Audio runs on the app-wide **shared `AudioManager`** (`shared/audio/`) as a pure transport playing the readers-owned **`AudioBehavior` contract** built by `buildPassageAudioBehavior` (`features/readers/audio/PassageAudioBehavior.ts`), driven through `useAudioManager` (`shared/hooks/`) and mirrored into the shared presentational `shared/store/audioStore.ts` snapshot (`status`/`currentIndex`/`rate`/`error`/`hasCompleted`).

1. **Behavior** — `buildPassageAudioBehavior({ passageId, sentences })` (readers-owned; `shared/audio` stays feature-free) produces a `sequence` `AudioBehavior` whose `sources` are one `PlayableItem` per sentence (ordered candidates per item). It wraps `passageService.fetchPassageAudio(passageId)` (`POST /v1/readers/passages/:id/audio`, service layer — no `apiClient` in features).
   - **Shared fetch path (guests + users):** the endpoint is `optionalAuth` — guests POST and get real signed URLs exactly like users (no guest short-circuit). `sources` is a lazy async producer that fetches the `SentenceAudioMap` ONCE per passage (in-flight deduped) — `source:"gcs"|"ondemand"` with a URL → candidates `[url, tts]`; `source:"failed"`/missing/empty URL → candidates `[]` (manager silent-skips, never a spinner); fetch failure → every sentence `[]` (silent skip). GCS cold-cache is the cost protector.
2. **Playback** — `ReadersPage` builds the behavior via `buildPassageAudioBehavior` and passes it to `useAudioManager({ behavior })`; the hook resolves `behavior.sources` and loads the items. Global play / per-sentence single-mode: `play(index, "sequence")` for global play (auto-advance → `completed` event), `play(index, "single")` for the per-sentence button (no auto-advance). The old `pendingIndex`/`pendingSingleIndex` store signals are gone.
3. **Fallback (candidate loop)** — the manager walks each item's candidates: `{kind:"url"}` plays via the shared `AudioEngine`; a URL-play media error calls `behavior.onUrlFailed` (→ `"fallback"`) and the manager advances to the next candidate — browser **SpeechSynthesis** (`BrowserTTS`, `shared/audio/`) for user sentences, then continues. `{kind:"tts"}` uses `BrowserTTS` directly; where TTS is unavailable (e.g. Android WebView) the manager emits `skipped` and continues — never a spinner. Autoplay-blocked converges on `status:"blocked"` → "tap to play" affordance.
4. **Completion** — the manager's `completed` event (mirrored as `hasCompleted`) replaces the old one-shot `hasJustCompleted`; `ReadersPage` calls `markCompleted` (idempotent).

## Stores

| Store          | Source                       | Purpose                                                                                                                                                                                                                                             |
| -------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `audioStore`   | `shared/store/audioStore.ts` | SHARED presentational audio snapshot: `status`, `currentIndex`, `rate`, `error`, `hasCompleted` (mirrored from the shared `AudioManager` by `useAudioManager`)                                                                                      |
| `readingStore` | `stores/readingStore.ts`     | Reading progress: `currentSentence`, `completedPassages`, `bookmarkedPassages`, `saveProgress`, `restoreSession`, `toggleBookmark`, `fetchBookmarks` (Zustand); `coachmarkDismissed` is the only persisted slice (localStorage, in-memory fallback) |

## Services

| Service                  | Source                               | Purpose                                                                  |
| ------------------------ | ------------------------------------ | ------------------------------------------------------------------------ |
| `passageService`         | `services/passageService.ts`         | `fetchPassages()`, `fetchPassage(id)`, `fetchPassageAudio(id)`           |
| `readingProgressService` | `services/readingProgressService.ts` | Sessions (GET/PUT), `completePassage`, bookmarks (list/add/remove/check) |

## Data Flow

```
ReaderLibrary / ReadingView (ReadersPage)
  ├── passageService.fetchPassages()  → GET /v1/readers/passages (optionalAuth; guests see 6 demos)
  ├── passageService.fetchPassage(id) → GET /v1/readers/passages/:id (pre-segmented sentences)
  ├── buildPassageAudioBehavior → useAudioManager({ behavior }) → shared AudioManager (pure transport)
  │     └── behavior.sources (guests + users share ONE path):
  │         passageService.fetchPassageAudio(id) → POST /v1/readers/passages/:id/audio (optionalAuth)
  │         (one fetch per passage; per-sentence [url, tts] candidates or [] silent-skip)
  ├── shared AudioManager (SequencePlaybackStrategy) → shared audioStore snapshot
  │     (AudioEngine URL playback · BrowserTTS candidate · completed event → markCompleted)
  ├── readingProgressService          → GET|PUT /v1/readers/sessions/:passageId
  │                                    POST /v1/readers/sessions/:passageId/complete
  │                                    GET|POST /v1/readers/bookmarks
  │                                    GET|DELETE /v1/readers/bookmarks/by-passage/:passageId
  └── openHub(entityRef)              → shared/hub-entry → LexicalHub (word→character→radical)
```

Reading progress: Zustand (`readingStore`) updates immediately → debounced (2s) backend sync → `beforeunload`/unmount final save. Guest state is ephemeral (in-memory only), except the coachmark dismissal, which persists for guests too (Story 39-5).

## Dependencies

- `@mandarin/shared-constants` — `ROUTE_PATTERNS.readers*` route patterns
- `shared/hub-entry` — `openHub()` for inline word lookup (LexicalHub)
- `shared/components` — `ErrorScreen`, `LoadingScreen`, `FilterChip`, shared `Button`, etc.
- Phase: sequencing metadata only — the readers route is **not** phase-gated (guests at Phase 1 render it like any other learner)
