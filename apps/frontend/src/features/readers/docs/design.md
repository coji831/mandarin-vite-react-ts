---
purpose: Design spec for graded readers — passage library, sentence-by-sentence reading, per-sentence audio, progress autosave
status: active
last-verified: 2026-12-30
type: design
---

# Feature: Readers — Design Spec

**Last Updated:** 2026-10-29
**Status:** Delivered (Epic 21 — Graded Readers MVP) · Phase D1 audio migrated to the shared `AudioManager` · reading is a route (`/read/:passageId`) on the dark ground with a real completion CTA

---

## Overview

The readers feature delivers the learner-facing graded reading experience: browse AI-generated passages by HSK level, read sentence-by-sentence with inline word lookup, play per-sentence audio, and auto-save reading progress (position, completion, bookmarks). It is the frontend half of the graded-readers pipeline (backend module `modules/readers/`).

The feature folder is `features/readers/` (not `graded-readers`).

## Layout & Routes

| Route              | Component (page container)            | Purpose                                                                             |
| ------------------ | ------------------------------------- | ----------------------------------------------------------------------------------- |
| `/read`            | `pages/learn/readers/ReadersPage.tsx` | Library view (list archetype)                                                       |
| `/read/:passageId` | `pages/learn/readers/ReadersPage.tsx` | One reading session (detail archetype)                                              |
| `/read/typing`     | `pages/learn/readers/TypingPage.tsx`  | The Pinyin typing drill (Epic 54 / Story 54-5): reads only, nothing typed is stored |

`ReadersPage` (the reader) and `ReadListPage` (the list) have **no phase gate** (never called `usePhaseGate`): `/read` renders for every visitor, including a Phase-1 guest — phase is sequencing metadata only. Guests can browse the 6 demo passages read-only (no generate / sessions / bookmarks).

## Components

| Component          | Source                           | Notes                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------ | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ReadingView`      | `components/ReadingView.tsx`     | The reader (Epic 54 / Story 54-3): Back, Show pinyin (Switch), sentences, Show meaning, Play / Pause, Slower, Finish reading. Presentational; loading and error frames inside it. Observes reading POSITION against the viewport.                                                                                                                                                   |
| `CharacterSheet`   | `components/CharacterSheet.tsx`  | The character sheet of the reader (Epic 54 / Story 54-4): one character in the shared `Sheet`, "From <word>", the parts (a radical part links to `/library/radicals`), Play and Save. Save uses the one-character word lookup; no row gives "No card for this character yet". Parts come from `useCharacterDecomposition`.                                                          |
| `SentenceDisplay`  | `components/SentenceDisplay.tsx` | One sentence: every word a button at least 44px high (`--sp-control-height`) that opens the word sheet; punctuation stays with the word before it; pinyin and translation lines controlled by the page; the playing sentence is highlighted.                                                                                                                                        |
| `useFinishPassage` | `hooks/useFinishPassage.ts`      | "Finish reading": the only action that marks a text finished (`POST /v1/readers/sessions/:id/complete`, signed-in only). A failed save keeps the reader in place.                                                                                                                                                                                                                   |
| `ReadList`         | `components/ReadList.tsx`        | The read list at `/read` (Epic 54 / 54-2): HSK 1-6 chips, text cards (signed-in: "Title · N% known", guest: title, finished: "Title · Read"), loading, error (offline copy), and empty-level states with "Show an easier level"; props only                                                                                                                                         |
| `TypingDrill`      | `components/TypingDrill.tsx`     | The typing drill at `/read/typing` (Epic 54 / 54-5): one Hanzi word, Pinyin field, Show answer (pinyin, then meaning), Next (hidden on the last word), Back and Done; loading, error and no-words states; props only                                                                                                                                                                |
| `useTypingDrill`   | `hooks/useTypingDrill.ts`        | Drill state and reads (Epic 54 / 54-5): the level words from GET passages and GET passages/:id, the meaning from GET words/:glyph on first reveal only; no write                                                                                                                                                                                                                    |
| `PivotReadiness`   | `components/PivotReadiness.tsx`  | Readiness diagnostic on `/library/foundations/reference` (Epic 40 / Story 40-7). Container over `usePivotStatus`, rendering the presentational `PivotReadinessView` (Storybook surface). One sentence from pivot-status, Empty when the ratio is null, never a score. A failed refresh shows the last known status with a neutral notice; only a browser-offline state says offline |
| `usePivotStatus`   | `hooks/usePivotStatus.ts`        | Pivot status from `GET /v1/progression/pivot-status` (Epic 40 / Story 40-6). States `idle`/`loading`/`ready`/`error`; only `ready` reports `pivoted` or the preview. Acknowledgment is a POST followed by a status refresh; a failed acknowledgment is `acknowledgeFailed`, separate from the status state                                                                          |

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
| `passageService`         | `services/passageService.ts`         | `fetchPassages()`, `fetchPassageDetail(id)`, `fetchPassageAudio(id)`     |
| `readingProgressService` | `services/readingProgressService.ts` | Sessions (GET/PUT), `completePassage`, bookmarks (list/add/remove/check) |

## Data Flow

```
ReadListPage → useReadList → ReadList (/read)
ReadersPage → ReadingView (/read/:passageId); WordSheet (features/session) for a tapped word; CharacterSheet for one character of it (Epic 54 / Story 54-4)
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
  └── useFinishPassage                → POST /v1/readers/sessions/:passageId/complete (signed-in only)
```

Reading progress: Zustand (`readingStore`) updates immediately → debounced (2s) backend sync → `beforeunload`/unmount final save. Guest state is ephemeral (in-memory only), except the coachmark dismissal, which persists for guests too (Story 39-5).

## Dependencies

- `@mandarin/shared-constants` — `ROUTE_PATTERNS.readers*` route patterns
- No dependency on `features/session`. The page (`pages/learn/readers/ReadersPage.tsx`) imports `WordSheet` from `features/session` for a tapped word and wires it to the reader; the Explain slot rides in it, and the character buttons are an optional `onOpenCharacter` the reader passes
- `@coji831/spine-react` — `Button`, `Alert`, `Box`, `Switch` imported at the call site
- Phase: sequencing metadata only — the readers route is **not** phase-gated (guests at Phase 1 render it like any other learner)
