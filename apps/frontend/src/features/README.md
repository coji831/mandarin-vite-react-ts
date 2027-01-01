---
purpose: Feature docs index — per-feature design docs (11 of 29 features have a design doc)
status: active
last-verified: 2026-12-23
type: area-index
---

# Features

This directory contains the main features of the application, organized following a feature-based architecture. Each feature is contained in its own directory with its own components, state management, and documentation.

## Feature Organization

Each feature should be organized as follows:

```
feature-name/
  ├── components/      # Feature-specific UI components
  ├── context/         # Context providers for feature state
  ├── hooks/           # Custom hooks for feature logic
  ├── pages/           # Page components for routing
  ├── utils/           # Utility functions for the feature
  ├── types.ts         # TypeScript types for the feature
  └── docs/            # Feature-specific documentation
      ├── design.md    # Design documentation
      └── api-spec.md  # API specification
```

## Available Features

| Feature                | Description                                                                                                                                                           | README                             |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| **auth**               | JWT-based authentication with login, register, and token refresh                                                                                                      | [`auth/README.md`](auth/README.md) |
| **character-hub**      | Slide-up overlay panel showing character/word details, radical decomposition, mnemonics                                                                               | —                                  |
| **foundations**        | Phase 1 learning: pinyin, tones, strokes, animations                                                                                                                  | —                                  |
| **grammar**            | Searchable grammar pattern reference — HSK/phase filters, LexicalHub GrammarHub                                                                                       | —                                  |
| **chengyu**            | Searchable idiom (成语) reference — search/theme/era filters, related idioms, ChengyuHub                                                                              | —                                  |
| **quiz**               | Phase-gated assessment via Strategy pattern with multiple quiz modes                                                                                                  | —                                  |
| **radicals**           | Radical browser, detail cards, radical trees, character decomposition                                                                                                 | —                                  |
| **review**             | SRS flip-card practice with SM-2 scheduling, multiple content types                                                                                                   | —                                  |
| **dashboard**          | Learning statistics and activity overview                                                                                                                             | —                                  |
| **content-plan**       | Dashboard ContentPlanStrip: the rule-scheduled daily plan with a cached summary (Epic 44; distinct from Epic 35 daily-plan)                                           | —                                  |
| **made-for-you**       | Made-for-You lesson builder (Epic 44). Its page and `/read/made-for-you` were removed in Epic 54; the feature code and backend stay                                   | —                                  |
| **lexical-hub**        | Entity detail hub — modal overlay hosting entity-specific detail panels                                                                                               | —                                  |
| **phonetic-clusters**  | DB-driven phonetic family browsing with HSK filtering                                                                                                                 | —                                  |
| **readers**            | Graded readers — passage browsing/reading, sessions, bookmarks, in-text word lookup                                                                                   | —                                  |
| **word-hub**           | Word detail panel — pinyin, definitions, HSK, character chips, measure words                                                                                          | —                                  |
| **goal-router**        | Goal-based track router wizard at `/start` — four steps, shared decision matrix, guest local storage + sign-in handoff                                                | —                                  |
| **library**            | Library page content source and item→hub contract                                                                                                                     | —                                  |
| **progress**           | Progress page data (`useProgressSummary`) and its summary card                                                                                                        | —                                  |
| **tone-gate**          | Gate wizard at `/start/tone` — reference steps, 20 tone-pair drills, resumable progress, `PitchRecorder` provider slot, retry guidance                                | —                                  |
| **audio-first**        | Fast Casual audio-first session cue — `AudioWindowCue` (replay + 5 s answer-window chip), `useResponseWindow`, `useAudioFirstTrack`, offline/audio-failure state view | —                                  |
| **speaking**           | A1 shadowing + A2 read-aloud speaking practice (`PitchRecorder`, score feedback, guest quota). No route mounts it since Epic 56; its removal is epic 57               | —                                  |
| **speaking-guardrail** | The speaking hub at `/speak` with its log and tutor sheets, the weekly speaking target, the guest log and the offline log queue (Epics 37, 56)                        | —                                  |
| **script-preference**  | Simplified or traditional display choice — the `/settings` "Characters" card and identity sync (Epic 49)                                                              | —                                  |

## Documentation

Each feature should include its own documentation in the `docs/` folder. See the [docs/](../../docs/) folder for project-wide design and implementation documentation.

> **Frontend conventions:** See [Frontend Conventions](../../../../../docs/guides/conventions/frontend.md) for coding standards, naming rules, and export patterns.
