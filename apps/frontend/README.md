# Frontend Application

React + TypeScript + Vite application for PinyinPal Mandarin learning platform.

> **For detailed setup, architecture patterns, state management, and development workflow:** See [Frontend Development Guide](../../docs/guides/setup/frontend-development.md).

## Quick Start

```bash
# Install dependencies (from project root)
npm install

# Start development server
npm run dev  # Runs on http://localhost:5173

# Build for production
npm run build

# Preview production build
npm run preview
```

## Features

### Foundations

Interactive pinyin system guide with clickable initials/finals grid (21 initials + 39 finals), tone-colored display, and TTS audio playback. Tones reference with pitch contour visualization, pair drills, and sandhi rules (3rd tone, 一, 不). Stroke order reference covering 8 basic strokes and 4 rules with Hanzi Writer SVG animations and character search.

### Review

SRS flip-card practice for the five `SRS_ITEM_TYPES` (`pinyin-syllable`, `tone-syllable`, `radical`, `character-radical`, `word`) — the `word` type reuses the pinyin step. Strategy-driven flow. Server-side scheduling is FSRS via `@mandarin/srs-core` (Epic 45); the guest review source schedules in memory with the same package: `useReview.ts` calls `recordGuestRating` for guests (no request, no storage write), and registered users post through `reviewService.recordRating`. Supports source filtering (due, recent, all); the `ReviewPicker` lives on the `ReviewPage` overview entry only. Standard HSK surfaces show the `WRITING_SUBSET_COPY` line (entry + `ReviewComplete`). On `fast_casual` the audio-first cue from `features/audio-first` (`AudioWindowCue`: replay button plus a 5 s answer-window `Chip`) renders on audio items; the review items endpoint does not send `responseWindowMs`, so the cue falls back to the shared `FAST_CASUAL_RESPONSE_WINDOW_MS`.

### Quiz

Strategy-pattern practice engine with eight registered formats: `audio-to-pinyin-tone` (Phase 1 gate), `tone-judgment` (Phase 1, written sandhi — no audio), `ime-simulator` + `radical-gate` (Phase 2 gate), `listening-dictation` (Phase 2), `cloze` + `sentence-building` (Phase 3), and `comprehension` (Phase 3, `ComprehensionQuestionView` — typed answer graded server-side, multiple-choice choice branch). One exhaustive `QUESTION_VIEWS` map dispatches every format, so a new format cannot ship without its surface. Session length comes from the backend config — ten questions for `audio-to-pinyin-tone` and `radical-gate`, 25 for `ime-simulator`, and five for `tone-judgment`, `listening-dictation`, `cloze`, `sentence-building`, and `comprehension`. Each session ends in a shared `CompletionSlot` holding exactly one position-locked primary action, and announces its verdicts through one session-level status region. Guests are scored locally and write no server row.

### Auth

JWT-based authentication and session management (LoginForm, RegisterForm, AuthContext).

### Character Hub

Character detail panel with identity card, mnemonics, radicals, readings, common words, and stroke animation.

### Dashboard

Learning statistics and activity overview — `DashboardWelcome` hero plus `DashboardSections` (activity overview, stats), with a `DashboardGuest` variant for logged-out visitors. `DailyPlanStrip` (mounted in `DashboardSections`, `useDailyPlan` → `GET /v1/study/queue`) shows today's banded plan from the server bands (Standard HSK, or the audio-first mix for `fast_casual`) with loading/empty/gated/error/degraded states and is hidden for guests.

### Lexical Hub

Entity detail hub — modal overlay hosting a registry of entity-specific detail panels (CharacterHub, WordHub), opened via `openHub()`.

### Phonetic Clusters

DB-driven phonetic family browsing with HSK filtering (cluster membership from `GET /v1/phonetic-clusters`).

### Grammar

Searchable HSK/phase-tagged grammar pattern reference — `/library/grammar` page (`GrammarPage`, `PhaseGate` 2) with search/filter and locked higher-phase cards, TTS example-sentence audio, and `GrammarHub` detail panel with clickable word tokens → Character Hub cross-linking (data via `GET /v1/grammar/patterns`).

### Chengyu

Searchable idiom (成语) reference — `/library/idioms` library page (`ChengyuPage`) and `ChengyuHub` detail panel in the LexicalHub (data via `GET /v1/chengyu/idioms`). Open to every visitor — phase is sequencing metadata, never a route gate.

### Radicals

Radical browser, detail cards, and dual radical/phonetic trees.

### Readers

Graded readers (Epic 54): the read list at `/read` (`ReadList`, HSK level chips), the reader at `/read/:passageId` (`ReadingView` with `SentenceDisplay`, sentence highlight, Show pinyin, Show meaning, audio and Finish reading), the Pinyin typing drill at `/read/typing` (`TypingDrill`), and the character sheet (`CharacterSheet`). A tapped word opens the shared `WordSheet` from the session feature; its Character buttons open `CharacterSheet`.

### Goal Router

Goal-based track router wizard at `/start` — four steps (`Step N of 4`: objective, timeline, handwriting tolerance, preview/confirm) with an explicit "not sure" option and a certification-gated syllabus line. The shared decision matrix is display/prefill only; registered learners commit through `POST /v1/goal-router/decisions`, guests save to `localStorage` (`pinyinpal.goalRouter.v1`) with a sign-in handoff. The preview step consumes `GET /v1/goal-router/preview` (`useLoopPreviews` + `goalRouterService.fetchLoopPreviews`): the real deterministic `standard_hsk` and `fast_casual` loop cards render, and a null slot still shows an honest per-slot `Empty`; preview issues no decision POST and no storage write. No route guard; links to `/start/tone` when the server reports the gate unpassed (link-only).

### Tone Gate

Gate wizard at `/start/tone` (`ToneGatePage`) — initials/finals reference, four tones plus neutral, 20 tone-pair drills, one task per step, resumable progress, retry guidance naming the failing pairs. The drill step fills its provider slot with the registered shared `PitchRecorder` (pitch-contour-first recording + evaluating spinner + 504 latency retry fallback). Posts to `POST /v1/tone-gate/attempts` with the take id as `Idempotency-Key`; a guest 4th attempt renders the server's self-check guidance with no pass, token or queue; the pass CTA links to `/start` when `track` is null.

### Speaking

The speaking hub at `/speak` (`SpeakingPage`, `features/speaking-guardrail`): this week's minutes against the target, the next prompt, Log time and a tutor sheet. The prompt screen at `/speak/prompt` (`SpeakingPromptPage`) shows a short sentence with Model, Record and Mine; Done goes to the hub with the log sheet open for that prompt. Minutes and heard/said marks that fail to send wait in per-user queues; a guest's minutes stay on the device, and a recording is never uploaded or scored.

The Epic 31 shadowing code (`features/speaking`) is no longer on any route; epic 57 removes it.

### Word Hub

Word detail panel — pinyin, definitions, HSK badge, constituent character chips, and measure words (量词).

### Exam Prep

HSK mock exam: one 40-question mock (20 listening, 20 reading) on one 20-minute clock. The intro at `/test/mock` (`ExamMockIntroPage`) starts it, the question screens at `/test/mock/question` (`ExamMockQuestionPage`) run it, and `/test/results` (`ExamResultsPage`) shows the score, prediction and history. Data goes through `examPrepService` to `/v1/exam-prep/*`; a guest's score is session-local (`examSessionStore`), a signed-in learner's attempt is persisted. The timer is the shared `CountdownTimer`.

### Script Preference

Simplified or traditional characters, chosen in the "Characters" card on `/settings` (`ScriptPreferenceCard`). Only painted text changes, through `useHanzi()`. A registered learner's choice is saved through `/v1/preferences/script`; a guest's lasts for the browser session. Writing practice stays simplified. See the [design doc](src/features/script-preference/docs/design.md).

### Navigation & Account

Five tabs (Today, Read, Speak, HSK, Progress) as a collapsible `SideNav` rail above 767px and a `BottomNav` bar below, from one list in `shared/constants/tabs.ts` (no locked or disabled tab); a top-bar Menu in a shared `Sheet` (Library, Assistant, Settings; guest Create account and Sign in), with Sign out and Profile on `/settings`; thin `/profile` + `/settings` pages; shareable search-param deep links via `SEARCH_PARAMS`/`buildSearchParams`/`useSearchParamState`/`useSearchParamsBatch`.

## Available Scripts

| Command                   | Description                            |
| ------------------------- | -------------------------------------- |
| `npm run dev`             | Start Vite dev server with HMR         |
| `npm run build`           | Production build to `dist/`            |
| `npm run preview`         | Preview production build locally       |
| `npm test`                | Run changed-scope tests (Vitest + RTL) |
| `npm run test:watch`      | Run tests in watch mode                |
| `npm run test:coverage`   | Run tests with coverage report         |
| `npm run test:full`       | Run the full test suite (Vitest + RTL) |
| `npm run test:ui`         | Run tests in the Vitest UI             |
| `npm run lint`            | Run ESLint across the frontend         |
| `npm run lint:css`        | Run Stylelint on CSS files             |
| `npm run format`          | Format source with Prettier            |
| `npm run storybook`       | Start Storybook dev server (port 6006) |
| `npm run build-storybook` | Build the Storybook static site        |
| `npm run test-storybook`  | Run Storybook story tests              |

> **Visual QA:** `npm run chromatic --workspace=@mandarin/frontend` (needs `CHROMATIC_PROJECT_TOKEN`).

## Environment

```env
VITE_API_URL=http://localhost:3001  # Backend URL (dev)
```

> All frontend vars must start with `VITE_`. See [Environment Setup Guide](../../docs/guides/getting-started/environment-setup.md).

## References

- [Frontend Development Guide](../../docs/guides/setup/frontend-development.md) — Setup, architecture, conventions
- [Frontend Conventions](../../docs/guides/conventions/frontend.md) — Coding standards and patterns
- [State Management Patterns](../../docs/guides/conventions/state-management.md) — Context + reducer patterns
- [API Client Patterns](../../docs/guides/conventions/api-client.md) — Service layer conventions
- [Features README](../../docs/../apps/frontend/src/features/README.md) — Feature module organization
- [Routing Constants](../../docs/../apps/frontend/src/shared/constants/paths.ts) — Type-safe route definitions

## Deployment

The web app is built with `VITE_API_URL=/` and served by the backend: see the
[Deployment Guide](../../docs/guides/operations/deployment.md).

## Configuration Files

- **`vite.config.ts`**: Vite and Vitest configuration
- **`tsconfig.json`**: TypeScript configuration (strict mode enabled)
- **`package.json`**: Dependencies and scripts

## Related Documentation

- **System Architecture**: [../../docs/architecture.md](../../docs/architecture.md)
- **Code Conventions**: [../../docs/guides/conventions/frontend.md](../../docs/guides/conventions/frontend.md)
- **Vite Configuration**: [../../docs/guides/setup/vite.md](../../docs/guides/setup/vite.md)
- **Testing Guide**: [../../docs/guides/testing/frontend.md](../../docs/guides/testing/frontend.md)
- **React Patterns**: [../../docs/knowledge-base/frontend/frontend-react-patterns.md](../../docs/knowledge-base/frontend/frontend-react-patterns.md)
- **State Management**: [../../docs/knowledge-base/frontend/frontend-state-management.md](../../docs/knowledge-base/frontend/frontend-state-management.md)

## Troubleshooting

### Common Issues

**Port 5173 already in use**:

```bash
# Windows
netstat -ano | findstr :5173
taskkill /PID <PID> /F

# Or change port in vite.config.ts
server: { port: 5174 }
```

**Module not found errors**:

```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

**TypeScript errors after git pull**:

```bash
# Regenerate types
npm run build
```

**Cookies not working in development**:

- Check `VITE_API_URL` points at your local backend, so the client sends cookies
- Check `APP_ORIGIN` matches the address you open the app on (CORS)
- See [Vite Configuration Guide](../../docs/guides/setup/vite.md)

**More Help**: See [Troubleshooting Guide](../../docs/guides/operations/troubleshooting.md)
