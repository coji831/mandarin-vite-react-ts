---
purpose: "High-level system design decisions, architectural patterns, and technology choices"
status: active
last-verified: 2026-12-29
type: architecture
---

# System Architecture

> **Purpose:** High-level system design decisions, architectural patterns, and technology choices.  
> **For Implementation Details:** See feature-specific docs in `apps/backend/docs/` and `apps/frontend/src/features/*/docs/`.

## Table of Contents

- [Overview](#overview)
- [Monorepo Structure](#monorepo-structure)
- [Backend Architecture](#backend-architecture)
- [Frontend Architecture](#frontend-architecture)
- [Data Flow & Integration](#data-flow--integration)
- [Caching Strategy](#caching-strategy)
- [Authentication & Multi-User](#authentication--multi-user)
- [Quiz & Review System](#quiz--review-system)
- [External Services](#external-services)

---

## Overview

PinyinPal is a **full-stack Mandarin learning platform** built with:

- **Frontend**: React 19.1.0 + TypeScript + Vite
- **Backend**: Node.js + NestJS 11 (Express adapter), which also serves the built frontend (Railway)
- **Database**: PostgreSQL with Prisma ORM (hosted on Neon)
- **Cache**: Redis (Upstash) for API response caching
- **External APIs**: Google Cloud TTS, Google Cloud Storage, Gemini AI

**Architecture Style:** Monorepo with npm workspaces, Modulith (Modular Monolith) on backend, Feature-Based Frontend

## Monorepo Structure

```
mandarin-vite-react-ts/
├── apps/
│   ├── frontend/          # React application (Vite + TypeScript)
│   └── backend/           # NestJS API (Node.js + Prisma)
├── packages/
│   ├── shared-types/      # Shared TypeScript interfaces
│   ├── srs-core/          # FSRS scheduling (pinned ts-fsrs 5.4.1), shared by FE and BE
│   ├── shared-constants/  # API routes, HSK levels, regex patterns
│   └── shared-utils/      # Shared utility functions
├── docs/                  # Architecture, guides, business requirements
├── content/              # Version-controlled content (aggregate JSON files)
│   ├── manifest.json     # Content manifest
│   ├── characters/       # characters.json + index.json (aggregate, not per-entity)
│   ├── radicals/         # radicals.json + index.json
│   ├── words/            # words.json + index.json
│   ├── pinyin/ strokes/ tones/ references/   # Reference data sets
│   └── seed/             # Seed pipeline source — phase1/, phase2/ aggregate JSON
└── infra/                 # Terraform: Google projects, buckets, Neon
```

**See detailed structure:**

- Backend: [apps/backend/README.md](../apps/backend/README.md)
- Frontend: [apps/frontend/README.md](../apps/frontend/README.md)

## Backend Architecture

**Pattern:** Modulith (Modular Monolith) — modules pick their own internal pattern

**Layer Separation (Modular Monolith):**

- **App Layer** (`src/nest/`): NestJS 11 shell — entry (`main.ts`), composition root (`app.module.ts`), shared app config (`configure-app.ts`), HTTP-layer parity (exception filter, requestId middleware, rate-limit). The Express `src/app/` (index/routes/container) is retired.
- **Module Layer** (`src/modules/*/`): Per-domain modules containing `nest/` (Nest controllers/modules), `services/` or `use-cases/` (business logic), `repositories/` (data access), `types/` (typed interfaces)
  - Current modules (36): `activity`, `ai`, `assistant`, `audio`, `audit`, `auth`, `bridge`, `carryover-weight`, `characters`, `chengyu`, `curriculum-hsk-admin`, `exam-prep`, `foundations`, `goal-router`, `grammar`, `health`, `mnemonics`, `observability`, `phonetic-clusters`, `pivot`, `preferences`, `progress`, `progression`, `quiz`, `radicals`, `readers`, `release-flags`, `retrieval`, `review`, `session-run`, `speaking-guardrail`, `speech-scoring`, `study`, `telemetry`, `tone-gate`, `words`
  - **`modules/assistant/`** — the Explain assistant (Epic 42): `POST /v1/assistant/explain` (`OptionalAuthGuard`; cache-first chain curated, `ExplainCache`, shared db rows, then generation through `IAIGateway` on a miss) and `POST /v1/assistant/feedback` (`RequireAuthGuard`, "report a mistake" rows in `AssistantFeedback`). The conversation turn surface (Epic 43): `POST /v1/assistant/turns` (`OptionalAuthGuard`, `202 {turnId}`, quota consumed through `IAIQuota` before the model call) and `GET /v1/assistant/turns/:turnId/events` (`@Sse` named events, `Last-Event-ID` replay; no guard, the turn UUID is the capability). Session memory is Redis-only (`assistant:conv:<ownerKey>:<sessionId>`), and the model adapter is `FakeAssistantModelAdapter` until a later epic wires the real model. **`modules/retrieval/`** — the deterministic `Retriever` seam (Epic 42): `DeterministicRetriever` and the `PhaseScope` ranking filter; no embeddings. The content lane (Epic 44, M1): `POST /v1/assistant/generate/content` (`OptionalAuthGuard`; the Content-Guardian accepts or refuses a candidate before the `IAIQuota` charge, and a guest with an empty studied set is refused) and `GET /v1/assistant/daily-plan` (`OptionalAuthGuard`; rule-scheduled tasks, one summary cached per user and UTC day, a guest gets the rule-only plan). `C17JudgeService` judges a 10 % sample of generations against the system spend cap, never the learner quota. The nudge rule now reads a store-backed opt-in and learner timezone (Epic 46): `GET`/`PUT /v1/assistant/nudge-preference` (`RequireAuthGuard`, IANA zone validated, no row means opted out) over the `NudgePreference` model. **`modules/exam-prep/`** — HSK mock exams by part (Epic 46): `POST /v1/exam-prep/mocks/start` (public, authored items only, deterministic per seed), `POST /v1/exam-prep/mocks/submit` (`OptionalAuthGuard`; a registered user's attempt is persisted as an `ExamAttempt`, a guest's is not), `GET /v1/exam-prep/attempts` (`RequireAuthGuard`), `POST /v1/exam-prep/predictions` and `POST /v1/exam-prep/summaries` (`OptionalAuthGuard`; the summary is LLM-generated, Guardian-validated and under `IAIQuota` for a user, deterministic for a guest).
  - **`modules/ai/`** — the AI seam (Epic 34): `IAIGateway` over `GeminiClient` (task routing + ordered provider fallback + Zod-validated structured output), `AICallLog` writer (one row per call) + partition retainers, `IAIQuota` (`QuotaService` — guest demo meters, registered token budget, idempotency memo, guest-spend circuit breaker read), the cost snapshot + alerts behind `GET /api/v1/ai/cost`; prompts live in `apps/backend/src/prompts/`.
  - **`modules/audio/`** — the audio capability (renamed from the scaffolded `modules/tts` — capability modules are named after the capability, never the provider): HTTP-free `AudioService` facade → `AudioSynthesizer.synthesizeToPath` (path-parameterized exists-or-synthesize primitive) → `AudioPathCache` (Redis path cache + per-key single-flight) → `AudioUrlSigner` (signed URLs). HTTP mapping lives in `modules/audio/nest/` and mounts the public `POST /v1/tts` wire path.
- **Shared Layer** (`src/shared/`): Cross-cutting — `infrastructure/` (external clients, cache, database, security), `middleware/`, `utils/`, `config/`. **Never contains capability logic**: `shared/infrastructure/external/` holds Tier-0 raw clients (`GCSClient`, `GoogleTTSClient`, `GeminiClient`) and the Tier-1 resilient `GeminiService` (relocated from `shared/services/`). `shared/services/` and `shared/tts/` are retired.

**Dependency Rule:** API → Services/Use-Cases → Repositories → Infrastructure, never reverse

**Key Design Decisions:**

1. **NestJS 11 production entry** (`node dist/nest/main.js`): the Express surface is retired; the shell runs on the Express adapter with identical CORS / `trust proxy 1` / body-parser / rate-limit semantics
2. **ESM Modules**: TypeScript source uses `.ts` files; the `.js` extension in import paths refers to compiled output (Node.js ESM requires file extensions in imports)
3. **Dependency Injection**: Nest DI (providers + `useFactory`) over the modulith modules and the shared providers (`SharedModule`/`DatabaseModule`); services never touch Prisma directly
4. **Fail-Open Caching**: Redis failures never block requests (degrades to API calls)
5. **Repository Pattern**: All database access through repositories (abstracts Prisma)
6. **Types Directory**: Each module has `types/` with barrel re-exports; no `Record<string, unknown>` casts, no `as unknown as` double casts

**See detailed documentation:**

- Backend structure: [apps/backend/README.md](../apps/backend/README.md)
- Backend design decisions: [apps/backend/docs/design.md](../apps/backend/docs/design.md)
- API specification: [apps/backend/docs/api-spec.md](../apps/backend/docs/api-spec.md)
- Database schema: [apps/backend/DATABASE.md](../apps/backend/DATABASE.md)

## Frontend Architecture

**Pattern:** Feature-Based Organization with Zustand state management (shared + feature-scoped stores; auth uses a React Context)

**Structure:**

- **Features** (`src/features/`): Self-contained modules
  - **Auth**: User authentication and session management (LoginForm, RegisterForm, AuthContext)
  - **Dashboard**: Learning statistics and activity overview (DashboardSections, DashboardWelcome; the guest Today is `GuestToday` in first-visit); the `DailyPlanStrip` (`useDailyPlan`) renders today's banded Standard HSK plan from `GET /v1/study/queue` (Epic 35)
  - **Foundations**: Phase 1 learning path with Pinyin, Tones, Strokes, and Animations reference content
  - **Grammar** (`features/grammar`): searchable, HSK/phase-tagged grammar pattern reference — list/detail via `GET /v1/grammar/patterns` (+ `/patterns/:id`), detail panel in the LexicalHub `GrammarHub`, example-sentence audio, and word→Character Hub cross-linking
  - **Chengyu** (`features/chengyu`): searchable idiom (成语) reference — list/detail via `GET /v1/chengyu/idioms` (+ `/idioms/:id`), detail panel in the LexicalHub `ChengyuHub`, and the `/library/idioms` library page (open to every visitor — phase is sequencing metadata, never a route gate)
  - **PhoneticClusters** (`features/phonetic-clusters`): DB-driven phonetic family browsing — cluster membership from `GET /v1/phonetic-clusters` with HSK filtering
  - **Quiz**: Strategy-pattern-based practice engine — eight registered frontend formats (`audio-to-pinyin-tone`, `ime-simulator`, `radical-gate`, `cloze`, `sentence-building`, `listening-dictation`, `tone-judgment`, `comprehension` with `ComprehensionQuestionView`) dispatched through one exhaustive `QUESTION_VIEWS: Record<StrategyType, ComponentType>` map, so a new format cannot be added without naming its surface. Scored locally for guests, persisted for registered users; completion ends in a shared `CompletionSlot` (one position-locked primary).
  - **Review**: Strategy-driven SRS flip-card practice (`ReviewStrategy` registry covering all five `SRS_ITEM_TYPES` — `word` reuses the pinyin step) for pinyin, tone, radical, character-radical and word identification. Server scheduling is FSRS via `@mandarin/srs-core` (Epic 45 replaced interval-doubling; per-user parameters in `UserSrsParams`); the guest source schedules in memory with `srs-core` but the review hook does not yet call it. The picker lives on the `ReviewPage` overview entry, and Standard HSK surfaces carry the `WRITING_SUBSET_COPY` line (Epic 35)
  - **Radicals** (`features/radicals`): Radical browser, detail cards, and dual radical/phonetic trees (Phase 2 preview / Phase 3 full expansion)
  - **Character Hub**: Character detail panel with identity card, mnemonics, radicals, readings, common words, and stroke animation
  - **Word Hub** (`features/word-hub`): Word detail panel — pinyin, definitions, HSK badge, constituent character chips, and measure words (量词) fetched via `GET /v1/words/:id/measure-words`
  - **LexicalHub** (`features/lexical-hub`): Entity detail hub — modal overlay hosting a registry of entity-specific detail panels (CharacterHub, WordHub); opened from anywhere via `openHub()` in `shared/hub-entry`
  - **Readers** (`features/readers`, Epic 54): the read list at `/read` (HSK 1-6 chips, text cards with the known share), the reader at `/read/:passageId` (`ReadingView` with `SentenceDisplay`: sentence highlight, Show pinyin, Show meaning, audio, Finish reading), the character sheet, and the Pinyin typing drill at `/read/typing`; a tapped word opens the shared `WordSheet` (session feature), which opens `CharacterSheet` for each character
  - **Goal Router** (`features/goal-router`): goal-based track router wizard at `/start` — four steps (objective, timeline, handwriting tolerance, preview/confirm), display-only decision from the shared matrix, commit through `POST /v1/goal-router/decisions` (registered) or device-local `pinyinpal.goalRouter.v1` (guest, sign-in handoff); the preview step consumes `GET /v1/goal-router/preview` — the real deterministic `standard_hsk` loop renders, and the `fast_casual` null slot shows an honest per-slot `Empty` until the Epic 38 adapter; no route guard; links to `/start/tone` when the server reports the gate unpassed (link-only, Story 31-9)
  - **Tone Gate** (`features/tone-gate`): the `/start/tone` gate wizard — initials/finals reference, four tones plus neutral, 20 tone-pair drills, resumable progress, retry guidance naming failing pairs; posts a take to `POST /v1/tone-gate/attempts` with the take id as `Idempotency-Key`; pass CTA links to `/start` when `track` is null; the drill step fills its provider slot with `PitchRecorder`
  - **Today** (`features/today`, Epic 51): the signed-in `/` Today with the focus toggle (`features/focus`; `GET` and `PUT /v1/preferences/focus`, a guest value in local storage) and the daily step list from `GET /v1/assistant/daily-steps`
  - **Session** (`features/session`, Epic 51): the `/session` daily run (front, answer or miss, read, write, sentence, summary, then new words and the summary), saved and resumed through `GET`, `PUT` and `DELETE /v1/session/run`; a rating that fails to send is kept by `features/review/services/ratingOutbox`
  - **ContentPlanStrip** (`features/content-plan`, Epic 44): the dashboard card over `GET /v1/assistant/daily-plan`; hidden for a guest, offline and error states keep the dashboard usable. Named apart from Epic 35's `DailyPlanStrip`.
  - **Made-for-You** (`features/made-for-you`, Epic 44): the lesson builder (its page and `/read/made-for-you` were removed in Epic 54; the feature code and backend stay), posting `POST /v1/assistant/generate/content` through `madeForYouService`. "Start lesson" opens a session-local in-page stepper (`useLessonStepper`, Epic 46).
  - **Exam Prep** (`features/exam-prep`, Epic 46): the part picker, timed mock and results/prediction views at `/hsk`, `/test/mock` and `/test/results`, calling the `/v1/exam-prep/*` routes through `examPrepService`; a Zustand session store (`examSessionStore`) holds the in-memory mock, answers and guest attempts.
  - **Speaking** (`features/speaking-guardrail`, Epic 56): the hub at `/speak` (week minutes against the target, the prompt card, the log and tutor sheets) and the prompt screen at `/speak/prompt` (a short sentence with Model, Record and Mine, then Done); logs minutes through `/v1/speaking/log` and marks heard and said through `/v1/speaking/words`, each with a per-user offline queue; a guest's minutes stay on the device, and a recording is never uploaded
  - **Shadowing** (`features/speaking`, Epic 31): shadowing and read-aloud practice, no longer on any route; epic 57 removes it
- **Pages** (`src/pages/`): Route-level page orchestrators
  - `pages/learn/`: content and study pages (FoundationsPage with 4 sub-tabs; StartPage (the start screen, signed-in only) at `/start`; ToneGatePage at `/start/tone` (signed-in only); SpeakingPage at `/speak`; SpeakingPromptPage at `/speak/prompt`; `ContentPlaceholderPage` is a retained "Coming in a future update" placeholder with no current route consumer — no section is locked)
  - `pages/session/`: SessionPage at `/session`; bare `/session` renders the daily run (`SessionRunView`), and a `type` or `filter` query renders the existing ReviewPage (`pages/practices/`) until epic 57
  - `pages/practices/`: ReviewPage (reached through `/session` with `type` or `filter`), QuizPage and QuizSessionPage at `/test/quiz`
- **Router** (`src/router/`): React Router configuration
  - `Router.tsx`: the route tree under AppLayout; every address is a constant in `shared/constants/paths.ts`
  - `LearnRoutes.tsx`: the content and study routes, a pathless LearnLayout group (`/start`, `/read`, `/speak`, `/hsk`, `/write`, `/library/*`, `/test/mock`, `/test/results`, `/assistant`) — **no phase gate**: every route renders for every visitor (including a Phase-1 guest)
  - `legacyRedirects.ts` + `LegacyRedirect.tsx`: each moved address redirects to its new one, keeping parameters, query, hash and navigation state
- **Script display** (`features/script-preference`, Epic 49): a simplified or traditional choice on `/settings` that changes painted text only, through `useHanzi()` (`shared/hooks`) and a generated, lazy-loaded script map (`shared/script`); a registered learner's choice is stored through `GET` and `PUT /v1/preferences/script`, a guest's in `sessionStorage`; ids, request bodies, audio, grading and stored data stay simplified
- **Navigation & Account**: five tabs (Today, Read, Speak, HSK, Progress) from one list in `shared/constants/tabs.ts`: a persistent collapsible `SideNav` rail above 767px and a `BottomNav` bar below (both auth-free, no tab is ever locked); single-task screens hide the tabs and show a Close link; `AppTopBar` → Menu in a shared `Sheet` (Library, Assistant, Settings; guest Create account and Sign in) on every screen with tabs, with Sign out and the Profile link on `/settings`; thin `/profile` + `/settings` pages. URL state follows a single search-param convention (`SEARCH_PARAMS`/`buildSearchParams` in `shared/constants/searchParams.ts` + `useSearchParamState`/`useSearchParamsBatch` in `shared/hooks/useSearchParamState.ts`): route-scoped params, `replace: true` sub-state writes, shareable deep links.
- **Shared Layer** (`src/shared/`): Cross-cutting concerns
  - **api/**: HTTP client (axiosClient, aliased as `services`)
  - **audio/**: Transport-only playback core — `AudioManager` (app-wide singleton), `AudioEngine` (HTMLAudio), `BrowserTTS` (SpeechSynthesis), `AudioUrlCache`, playback strategies, and feature-free `contracts/` (default word `AudioBehavior`). It plays `PlayableItem[]` with ordered candidates; fallback policy is DATA (`candidates`), never a resolver. Never imports features/modules.
  - **components/**: Reusable UI primitives (Button, Input, Switch, Skeleton, ClassificationBadge, MnemonicCard, etc.)
  - **config/**: Application configuration (API_CONFIG)
  - **constants/**: Path constants, tone maps
  - **hooks/**: Shared React hooks (usePhaseGate for the server-issued phase gate — readiness signals only, never a navigation lock; useReview for SRS review sessions; useAudioManager / useAudioItemPlayback for audio playback)
  - **layouts/**: AppLayout (top bar, tabs, outlet), LearnLayout (scroll container around the outlet; holds no navigation)

### Component Hierarchy

The frontend follows a strict layering for component decomposition:

```mermaid
flowchart TD
    P[Page Route] --> FO[Feature Orchestrator]
    FO --> FC[Feature Components]
    FC --> SH[Shared UI Components]
    SH --> PR[Primitives]

    subgraph "src/pages/"
        P
    end
    subgraph "src/features/<feature>/components/"
        FC
    end
    subgraph "src/shared/components/"
        SH
    end
    subgraph "HTML + CSS Variables"
        PR
    end

    style P fill:#3b82f6,color:#fff
    style FO fill:#8b5cf6,color:#fff
    style FC fill:#10b981,color:#fff
    style SH fill:#f59e0b,color:#fff
    style PR fill:#6b7280,color:#fff
```

**Rules:**

1. **Pages** (`src/pages/`) — Route-level orchestrators, minimal JSX, delegates to features
2. **Feature components** (`src/features/<feature>/components/`) — Domain-specific compositions of shared UI
3. **Shared UI** (`src/shared/components/`) — Reusable primitives (Button, Input, Card patterns), never feature-specific
4. **Primitives** — Raw HTML elements styled with CSS variables from `globals.css`

**Before creating any component:**

1. Check `src/shared/components/index.tsx` — does a shared component already exist?
2. Check `DESIGN.md` — are there design tokens or component specs to follow?
3. Can the component be decomposed further? (If it does >2 things, split it)

**State Management:**

- **Pattern**: Zustand stores — shared stores in `src/shared/store/` (`userStore`, `uiStore`, `hubStore`, `audioStore`, `scriptStore`) plus feature-scoped stores (`mnemonicStore`, `quizSessionStore`, `readingStore`, `pictographMatchStore`); auth keeps a React Context (`AuthContext`)
- **Provider Hierarchy**:
  ```
  BrowserRouter → AuthProvider (auth) → AppLayout → LearnLayout → Outlet
  ```
- **Persistence**: Backend API (PostgreSQL) for progress, localStorage for device identity
- **Architecture**: store-scoped selectors over normalized state; no shared Context/reducer providers (retired). Two feature-local hooks still call React's `useReducer`: `features/bridge/hooks/useBridgeTransition.ts` and `features/writing-practice/hooks/useTraceCycle.ts`

**See detailed documentation:**

- Frontend structure: [apps/frontend/README.md](../apps/frontend/README.md)
- Feature modules: [apps/frontend/src/features/README.md](../apps/frontend/src/features/README.md)
- Frontend development guide: [Frontend Development Guide](./guides/setup/frontend-development.md)

#### Custom Data Fetching Hook

Custom data-fetching hooks (e.g., `useExamples`) with in-memory dedup and sessionStorage cache.

### Accessibility

**WCAG 2.1 AA compliance** for accessibility (ARIA labels, keyboard navigation, 44px+ touch targets, semantic HTML).

## Data Flow & Integration

**Content (static reference data) and User Data (dynamic progress) are separated at the storage layer and joined at query time.** See [Architecture Overview](../docs/architecture.md#content-data-flow) for the full design.

**Client → Server:**

```
Frontend Service → fetch(API_ROUTES.ttsAudio) → Vite Dev Proxy (dev) → Backend Controller
                                                 ↓
                                          Direct Request (prod)
```

**Backend Layers:**

```
Controller → Service (business logic) → Repository (database)
                ↓                            ↓
         External Client              Prisma ORM
         (Google TTS, Gemini)         (PostgreSQL)
                ↓
         Redis Cache (optional)
```

**Shared Constants:** `packages/shared-constants` ensures frontend/backend use identical API routes

**FE `shared/audio` ↔ BE `modules/audio` are peers in naming/responsibility only** — there is no cross-app import between them. The real seam is HTTP (`POST /v1/tts`, `POST /v1/readers/passages/:id/audio`) + `@mandarin/shared-types`. Frontend `shared/audio` is a transport adapter (playback + browser-TTS fallback) that plays `PlayableItem[]` and holds **no resolver concept** — fallback policy is expressed as data (ordered `candidates` per item) via feature-owned `AudioBehavior` contracts (the default word contract lives in `shared/audio/contracts/`; the passage contract is readers-owned). Backend `modules/audio` is the synthesis orchestrator (Google TTS + GCS + Redis) behind an HTTP-free capability module. Direction rule: shared never imports features/modules; cross-imports between shared modules go through barrels only (both enforced by `npm run check:module-boundaries`).

The passage-audio wire contract lives in `@mandarin/shared-types`: `AudioSource` (`"gcs" | "ondemand" | "failed"`), `SentenceAudioResult` (`{ url, source }`), and `PassageAudioResponse` (`{ audioUrls: Record<number, SentenceAudioResult> }`) — used by `POST /v1/readers/passages/:id/audio`. On-demand passage audio writes to `tts/{passageHash}/{i}.mp3` (identical to a future pre-gen path, `D4`); older on-demand objects from the word-namespace (`tts/{hash}.mp3`) are no longer referenced — a harmless cold cache, no migration needed.

**See detailed integration:**

- Dev server config: [Vite Setup Guide](./guides/setup/vite.md)
- Backend setup: [Backend Development Guide](./guides/setup/backend-development.md)

### Content Data Flow

Static content (characters, words, radicals, etc.) follows a separate path from dynamic user data:

```
┌──────────────────────────┐    ┌──────────────────────┐    ┌──────────────────┐
│ content/seed/phase2/*.json│ ──►│  prisma/seed.ts       │ ──►│  Prisma Models    │
│ (aggregate JSON, Git)     │    │  (bulk createMany)   │    │  (PostgreSQL)     │
└──────────────────────────┘    └──────────────────────┘    └────────┬─────────┘
                                                                     │
┌───────────────────┐     ┌──────────────────┐                       │
│  review_log table │ ◄── │  CRUD Progress   │                       │
│  (append-only)    │     │  API             │                       │
└───────────────────┘     └──────────────────┘                       │
                                                                     ▼
                                                            ┌───────────────────┐
                                                            │  Query API        │
                                                            │  (via Repositories)│
                                                            └───────────────────┘
```

**Key principles:**

- Content is authored as **aggregate JSON files** under `content/` (e.g., `content/characters/characters.json`, `content/words/words.json`) plus phase-based seed sources in `content/seed/phase2/` — not one JSON file per entity
- **All-in-DB**: content is bulk-loaded into Prisma tables by the seed pipeline; production reads content via Prisma repositories, never from JSON files at request time
- Entity relationships are stored in DB junction tables (CharacterRadical, WordCharacter, MeasureWordWord, etc.)
- Dynamic user data uses CRUD with an append-only `review_log` side-effect table
- The Read Model pre-joins content + relationships + progress for query optimization
- GCS is used for **binary assets only** (TTS audio); the legacy `ContentItem` registry table and its `ContentIndexService` sync were removed in migration `20260724160000_drop_deprecated_models`

#### Seed Pipeline (all-in-DB)

`apps/backend/prisma/seed.ts` reads the per-table aggregate JSON files from `content/seed/phase2/` and runs a **35-step hash-gated delta sync** into Prisma tables (run via `npx prisma db seed` from `apps/backend`; idempotent — safe to re-run). The hash-gated delta sync no longer blind-inserts with `createMany({ skipDuplicates: true })`: every run computes a per-row SHA-256 `content_hash CHAR(64)` over the DB-bound payload and writes only the delta — **unchanged rows → 0 writes**, edited rows propagate **and bump `content_version`**, NULL-hash rows (post-migration first run) reconcile without a version bump, and removed rows are pruned (log-only by default). Tables fall into three sync buckets: **Bucket A** — hash-gated diff via `syncTable` (25 tables; `Character`/`Word` use a chunked raw `INSERT … ON CONFLICT … DO UPDATE` bulk path); **Bucket B** — `SeedCheckpoint`-gated rebuild via `syncDerived` (derived projection tables: `CharacterReading`, `WordCharacter`, … deleted + rebuilt on change, checkpoint updated only after success); **Grammar (steps 27–29)** — `syncGrammar` syncs `GrammarPattern` → `GrammarExample` → `GrammarPatternRelation` inside ONE 120s interactive transaction (all-or-nothing, FK-safe); **Chengyu (steps 30–32)** — `syncChengyu` syncs `Chengyu` → `ChengyuExample` → `ChengyuRelation` inside ONE 120s interactive transaction (all-or-nothing, FK-safe). The reference tables added in migration `20260731045648_add_reference_tables` seed first (**Radical** 20, **Tone** 5, **PinyinPhoneme** 59, **TonePair** 6, **ToneRule** 3 — steps 2–6); Epic 29's inert **ToneGateDrill** (20, step 5b) seeds beside them. Then Characters → Readings/Radicals → WordCharacters → MeasureWordWord, etc. Production reads content through Prisma repositories only — `content/` is authoring source, never a runtime read. GCS serves binary assets only.

See the canonical reference: [Seed Pipeline Guide](./guides/data/seed-pipeline.md) (35-step order + FK table, regeneration flow, runbook, verification, idempotency rules).

## Caching Strategy

**Pattern:** Cache-Aside with Fail-Open

**Cached Resources:**

- **TTS Audio**: Redis stores the GCS **file path** keyed by SHA256 hash (`tts:path:{hash}`, 24-hour TTL); the MP3 audio lives in GCS, and returned signed URLs are short-lived (1-hour TTL, `TTS_SIGNED_URL_TTL_SECONDS = 3600`) and re-signed on every read
- **AI Feedback**: 24-hour TTL, keyed per word+answer combination
- **Due Words**: 5-minute TTL per user
- **Quiz Attempts**: Results cached per user
- **Mnemonic Stories**: 30-day TTL (AI-generated), no expiry (user-edited); stampede prevention via Redis SETNX

**Performance:**

- **Hit Rate**: 75% (TTS) after warmup
- **Latency**: <20ms (cache hit) vs 1.5-5s (API call + generation)
- **Cost Savings**: >50% reduction in Google Cloud API costs

**Error Handling:**

- Redis failures return `null` (treated as cache miss)
- Requests always complete, using live API if cache unavailable
- Monitoring: `GET /api/v1/metrics` (bearer `METRICS_TOKEN`; 404 when unset) exposes the Redis `cache.redis` hit/miss counters (`hits`, `misses`, `total`, `hitRate`) — fed only by `CacheService.get`; the health surface is split into `GET /api/v1/live` (liveness, no dependencies) and `GET /api/v1/ready` (dependency readiness: `redis`, `database`, `ttsCache`), with `GET /api/v1/health` kept as the legacy 5-key alias

**See detailed implementation:**

- Redis caching guide: [Caching Patterns Guide](./guides/operations/caching-patterns.md)

## Authentication & Multi-User

**Pattern:** JWT with Refresh Token Rotation

**Token Strategy:**

- **Access Token**: 15-minute expiration, httpOnly cookie, used for API auth
- **Refresh Token**: 7-day expiration, stored in database, rotated on each refresh
- **Rotation**: Prevents replay attacks (each refresh issues new token, invalidates old)

**Password Security:**

- bcrypt hashing with cost factor 10
- Rate limiting: 5 login attempts per minute per IP

**Progress Isolation:**

- All progress records filtered by `userId` (from JWT claims)
- Foreign key constraints ensure referential integrity
- Unique constraint on `(userId, wordId)` prevents duplicates

**Cross-Device Sync:**

- Progress automatically synced to PostgreSQL via `/api/v1/progress/*` endpoints
- Frontend uses optimistic updates (immediate UI response, server reconciliation)

**See detailed implementation:**

- Auth system: [apps/backend/docs/api-spec.md](../apps/backend/docs/api-spec.md#authentication)
- Environment setup: [Environment Setup Guide](./guides/getting-started/environment-setup.md)

## Quiz & Review System

The platform has two distinct assessment systems. **Quiz** is a timed, auto-scored assessment for phase gating — strategy-pattern-based with `QuizAttempt` records. **Review** is a self-paced, self-rated spaced repetition system using FSRS with active recall (prompt → type pinyin → select tone → self-rate retention).

### Practice Formats

The quiz engine is strategy-based on both sides, and the two registries are deliberately different supersets of one id vocabulary:

| Side     | Registered ids                                                                                                                                                       | Notes                                                                                                                                                                                                                     |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend  | 9 — `audio-to-pinyin-tone`, `ime-simulator`, `radical-gate`, `comprehension`, `qualification` + `cloze`, `sentence-building`, `listening-dictation`, `tone-judgment` | One module-level `STRATEGY_MAP` in `modules/quiz/strategies/registry.ts`; `qualification` is backend-only (its UI ships in a later epic); `comprehension` has a frontend view since Epic 35 (`ComprehensionQuestionView`) |
| Frontend | 8 — the gate formats, the four practice formats and `comprehension`                                                                                                  | Frontend-only union members `audio-to-pinyin` / `audio-to-tone` are legacy aliases with no strategy                                                                                                                       |

Phase assignment lives in the frontend's `PHASE_CONFIGS` (a config table, not a registry call): Phase 1 = audio-to-pinyin-tone + tone-judgment; Phase 2 = ime-simulator + radical-gate + listening-dictation; Phase 3 = cloze + sentence-building; Phase 4 = the Phase-2 formats again at `tier: 2`. The Practices card aggregates every quiz for `phase <= currentPhase` (`getQuizzesUpToPhase()`), so a passed phase's assessments remain available as optional practice — phases sequence content, they do not lock it.

Three invariants hold this together:

- **Exhaustive dispatch.** `QUESTION_VIEWS` is `Record<StrategyType, ComponentType>`, so adding a union member without its view is a type error. The same applies to the backend's single `STRATEGY_MAP` — the map used to be rebuilt as a function-local literal in two places, which is how the two lists drifted.
- **No migration per format.** `QuizAttempt.quizType` is an unconstrained `String`, and each format encodes its answer onto the existing columns (`pinyinInput`, `selectedTone`, `correctPinyin`, `correctTone`, `category`). `correct` stays server-derived. A format needing a structured payload gets its own epic and ADR.
- **Selection-layer banks.** Curated practice items are pinned anchors over the corpus (`content/seed/phase2/quiz-formats.json` → `metadata.quizFormats[]` on the anchor row), never duplicated question text, so there is one place for pinyin to drift.

Completion is a single shared region: `CompletionSlot` owns the one position-locked primary action and takes every secondary action as a node, which is what makes "one CTA per view" structural rather than policed. The session also mounts one polite status region, fed from the store, so a verdict, a question advance, a timer threshold and the final score are all announced from one node that survives every view swap.

A guest attempt writes **no** server row (`OptionalAuthGuard` returns a stub), so the results surface computes a guest's score from local state — the stub's `{totalScore: 0, maxScore: 0, passed: false}` must never be read as the score.

### Phase Gating

Users progress through 4 learning phases (Blueprint → Core 300 → Network → Advanced Fluidity), each with gate quizzes to unlock the next. Phase gate state is stored server-side (persisted `PhaseGate` row, updated when a gate quiz is passed).

#### Progression Gates

Computed per-user gate status is served by `GET /api/v1/progression/gates` (`ROUTE_PATTERNS.progressionGates`). Unlike the persisted `PhaseGate` row (which only reflects quiz-pass updates), this endpoint **re-evaluates each gate against current data**, so it surfaces gates that were passed outside the quiz flow:

- **`phase2Gate`** — IME Simulator score ≥80% (`GATE_THRESHOLDS.IME_SIMULATOR_MIN_SCORE = 20` of 25); already-passed users are grandfathered.
- **`characterCountGate`** — ≥500 distinct characters learned (`CharacterProgress` rows with `confidence > 0`).
- **`phase3To4Gate`** — comprehension: ≥60% on the passage comprehension quiz AND ≥90% known-word ratio in a passage at the learner's HSK level; falls back to a 5-question qualification quiz when no passage exists at that level.

The route uses `optionalAuth` — **guest users receive Phase-1-only gates**: all three gates come back `passed: false` with `reason: "GUEST"` and `details: "Guest — Phase 1 only"` (the reason is the `GUEST` lock code; the human-readable text is the `details` field), derived by `buildGuestGateStatus(createGuestPhaseGate())` from the same `{ currentPhase: 1, isGuest: true }` answer `GET /v1/progression/phase-gate` serves for that anonymous identity. Authenticated users get the computed per-user status. All threshold values live in `apps/backend/src/config/gate-thresholds.ts` (`GATE_THRESHOLDS`) — no magic numbers in service code.

> **Known gap:** `/v1/progression/gates` currently has **no frontend route consumer** — the UI reads the persisted `/v1/progression/phase-gate` instead. A gate passed outside the quiz flow (e.g. the ≥500 character-count gate) is computed server-side but not yet surfaced in the UI.

### Leech Detection

Items with repeated failures are flagged as "leeches" for targeted Pareto-based review.

### Backend Modules

- **Mnemonics module**: CRUD + AI generation of mnemonic stories per character via Gemini API, with 30-day caching and stampede prevention. Endpoints: `GET /api/v1/mnemonics/:glyph`, `POST /api/v1/mnemonics/:glyph`, `PUT /api/v1/mnemonics/:glyph`
- **Quiz module**: Strategy-based quiz engine, generates questions from content data, evaluates answers, manages attempt lifecycle. Nine registered ids behind one `STRATEGY_MAP`; the four practice formats read anchored questions from `metadata.quizFormats` first and fall back to generating from the corpus when a bank is absent or thin (fail-open, never a 500 for thin content)
- **Progression module**: Handles phase gating, foundation progress tracking, quiz attempt coordination with pass threshold evaluation
- **Review module**: Builds review items from content files and SRS state, schedules with FSRS (`packages/srs-core`); normalized exact item types (`REVIEW_ITEM_TYPE_ALIASES`), a `word` queue branch, the dimension-aware `srsKey()` and the additive `SrsCardState` mastery columns (`stabilityDays`, `productionSuccessCount`, `productionSessionCount`, `lastProductionAt`) with `audio_spoken` accounting in `recordRating` (Epic 35)
- **Grammar module**: searchable, HSK/phase-tagged grammar pattern reference — `GET /v1/grammar/patterns` (list with additive `search`/`hskLevel`/`phase` filters + `page`/`pageSize`) and `GET /v1/grammar/patterns/:id` (detail by `content_id` `gr_XXXX`, with `examples[].segments[]` + `relatedPatterns[]`); `optionalAuth`. Seeded from `content/seed/phase2/grammar-patterns.json` (153 patterns — L1 60 · L2 88 · L3 2 · L4 3, `gr_XXXX` business keys) via `syncGrammar`.
- **Chengyu module**: searchable idiom reference — `GET /v1/chengyu/idioms` (list with additive `search`/`theme`/`era` filters + `page`/`pageSize`) and `GET /v1/chengyu/idioms/:id` (detail by `content_id` `cy_XXXX`, with `examples[].segments[]` + `relatedIdioms[]`); public (no auth). Seeded from `content/seed/phase2/chengyu.json` (55 idioms, `cy_XXXX` business keys) via `syncChengyu`.
- **Goal-router module**: goal-based track decision — `POST /v1/goal-router/decisions` (`RequireAuthGuard`): validates and recomputes the shared three-question decision matrix, writes `track` + goal fields (`weeklyStudyHours`, `syllabusPreference`, `goalObjective`, `goalHorizon`, `handwritingTolerance`) through `LearnerTrackService.setTrack(..., TRACK_SOURCES.GOAL_ROUTER, goalProfile)` in one `prisma.$transaction` (history row `source = "goal_router"`); same-track re-run upserts goal fields without a history row; guests rejected (401/403).
- **Tone-gate module**: 20 inert drills + status read (`GET /v1/tone-gate/drills`, `GET /v1/tone-gate/status`) and the scoring orchestrator `POST /v1/tone-gate/attempts` (`OptionalAuthGuard`, `Idempotency-Key`) — sole server-side writer of `PhaseGate.toneGatePassed`/`toneGatePassedAt`, guest `toneGateToken` issued on pass, no fallback scoring path (scorer unavailable → 503 `SCORER_UNAVAILABLE`, latency > 1.5 s → 504 `SPEECH_API_LATENCY_EXCEEDED`).
- **Speech-scoring module**: the `ToneScorer` seam (M1 fixture scorer / `NotConfiguredToneScorer`), the idempotent result-only `ToneGateAttempt` store (no audio/f0 persisted), the guest attempt budget (`toneGateAttemptBudget` + per-guest counter), and `POST /v1/speaking/attempts` (`OptionalAuthGuard`, A1 shadowing + A2 read-aloud).
- **Study module** (Epic 35): `GET /v1/study/queue` (`OptionalAuthGuard`, no tone-gate lock since Epic 52, `limit` default 20 / range 10–50) — the band allocator (45 % / 42.5 % / 12.5 % largest-remainder, also the AC5 rebalancer), candidate pools (all HSK 1–2 words reachable via `digital_recognition`, writing strictly `Character.isHskHandwritingSubset = true`, grammar in `hskLevel asc, sortOrder asc` only after `PhaseGate.phase1Passed` and capped at 1/3 of the reading band), PS-02 audio suppression via the shared `isMastered`, confusable interleaving (A28(2)), 24 module-local chunk frames (AC12), and the closed two-track switch. `fast_casual` (Epic 38) composes `listening_speaking` and `reading_recognition` blocks only (`FAST_CASUAL_BAND_BOUNDS` 75-85 / 15-25 / 0, `casualSpokenRank <= 200` first, no grammar, no writing candidates loaded); its listening items carry `responseWindowMs = 5000` and `replayAllowed`. Guests and a null track stay empty. Writing is open to `fast_casual` learners: the writing refusal was removed in Epic 52 / Story 52-1 (`POST /v1/review/result`, `POST /v1/study/handwriting/rate`, the quiz pool).
- **Goal-router preview**: public read-only `GET /v1/goal-router/preview` returning `{ standardHsk: LoopPreview, fastCasual: LoopPreview | null }` — deterministic provider map in `modules/goal-router/providers/`; Epic 38 registered `FastCasualLoopPreviewProvider` in the `fastCasual` slot (a slot left `null` is still served as `null`).

**See detailed documentation:**

- Strategy pattern implementation: [Strategy Pattern (Frontend)](./knowledge-base/frontend/strategy-pattern-frontend.md)
- Spaced repetition algorithm: [Spaced Repetition Algorithms](./knowledge-base/learning-theory/spaced-repetition-algorithms.md)
- API specification: [apps/backend/docs/api-spec.md](../apps/backend/docs/api-spec.md#progress-tracking-endpoints)

## External Services

**Google Cloud Platform:**

| Service             | Purpose                                    | Client Location                                                          | Configuration              |
| ------------------- | ------------------------------------------ | ------------------------------------------------------------------------ | -------------------------- |
| Text-to-Speech      | Audio generation for vocabulary            | `src/shared/infrastructure/external/GoogleTTSClient.ts`                  | `TTS_SERVICE_ACCOUNT_JSON` |
| Cloud Storage (GCS) | Audio/file storage                         | `src/shared/infrastructure/external/GCSClient.ts`                        | `GCS_BUCKET_NAME`          |
| Gemini AI           | AI feedback, examples, mnemonic generation | `src/shared/infrastructure/external/GeminiClient.ts` via `GeminiService` | `GEMINI_API_KEY`           |

**Upstash Redis:**

- **Purpose**: API response caching (TTS, AI feedback, quiz sessions, due words)
- **Client**: `src/shared/infrastructure/cache/CacheService.ts`
- **Configuration**: `REDIS_URL` (from Upstash)

**Neon PostgreSQL:**

- **Purpose**: User accounts, progress tracking, authentication, gamification
- **Client**: Prisma ORM (`src/shared/infrastructure/database/client.ts`)
- **Configuration**: `DATABASE_URL`
- **Key Tables**: `User`, `Session`, `Character`, `CharacterReading`, `CharacterRadical`, `Word`, `WordCharacter`, `MeasureWord`, `MeasureWordWord`, `Passage`, `ReadingSession`, `Bookmark`, `PinyinSyllable`, `MnemonicStory`, `ReviewItem`, `ReviewLog`, `QuizAttempt`, `QuizAttemptAnswer`, `FoundationProgress`, `RadicalProgress`, `PhaseGate`, `StudyStreak`, `Chengyu`, `ChengyuExample`, `ChengyuRelation`

**Gamification System:**

Gamification (partial): a `StudyStreak` table exists and a ProgressPage placeholder UI renders streak/badge/XP sections, but there is no gamification module or API surface yet.

**AI Feedback System:**

Personalized error explanations for incorrect quiz answers via Gemini API, with Redis caching and timeout protection.

## Deployment Architecture

**Production Environment:**

| Component     | Platform | Updated by                   | Runtime       |
| ------------- | -------- | ---------------------------- | ------------- |
| API + web app | Railway  | `railway up`, by hand        | Node.js 24    |
| Database      | Neon     | migrations before each start | PostgreSQL 17 |
| Cache         | Upstash  | always on                    | Redis         |

**Development Environment:**

- **Frontend**: Vite dev server (port 5173) with HMR
- **Backend**: NestJS with `tsx watch` (port 3001) hot reload
- **API calls**: the frontend calls `VITE_API_URL` (localhost:3001) directly; the backend allows `APP_ORIGIN` by CORS

**CI/CD:**

- CI checks pull requests and `main`; nothing is deployed to staging or production automatically
- Previews follow `main`, and each pull request gets its own environment

**See deployment guides:**

- [Deployment Guide](./guides/operations/deployment.md)
- Environment variables: [Environment Setup Guide](./guides/getting-started/environment-setup.md)

## Testing Strategy

**Backend (Vitest):**

- **Unit Tests**: Services, repositories, utilities (mocked dependencies)
- **Integration Tests**: Full API flows with test database (transactional isolation)
- **Coverage**: Testing follows the Testing Trophy (unit → integration → E2E); no hard coverage gate is mandated.

**Frontend (Vitest + React Testing Library):**

- **Component Tests**: Render behavior, user interactions, accessibility
- **Hook Tests**: Custom hooks with `renderHook` utility
- **Integration Tests**: Feature flows with mocked backend

**See testing guides:** [Frontend Testing](./guides/testing/frontend.md) | [Backend Testing](./guides/testing/backend.md)

## Key Architecture Patterns

**Backend:**

- **Modulith Architecture**: Self-contained modules under src/modules/<name>/. Each module selects its internal pattern (Clean Architecture, CRUD, CQRS) based on business complexity. See backend-architecture.md for details.
- **Repository Pattern**: Abstracts Prisma ORM, enables testing with mocks
- **Dependency Injection**: Services receive dependencies via constructor/factory
- **Fail-Open Caching**: Redis failures degrade gracefully to API calls

📖 **Deep Dive:** [Backend Architecture Patterns](./knowledge-base/backend/backend-architecture.md) - Modulith Architecture, module patterns, CORS

**Frontend:**

- **Feature-Based**: Self-contained modules with own components/hooks/services
- **Zustand Stores**: Shared stores in `src/shared/store/` (`userStore`, `uiStore`, `hubStore`, `audioStore`, `scriptStore`) plus feature-scoped stores (`mnemonicStore`, `quizSessionStore`, `readingStore`, `pictographMatchStore`); auth keeps a React Context (`AuthContext`) — no `useReducer` in `src/`
- **Scoped Selectors**: Store-scoped selectors over normalized state (immutable updates)

**Shared:**

- **Monorepo**: Shared types/constants ensure API contract consistency
- **Fail-Fast Validation**: Input validation at API boundary (controllers)
- **Structured Logging**: Consistent log format for debugging and monitoring

## Related Documentation

- **Implementation Details**: [docs/issue-implementation/](./issue-implementation/)
- **Business Requirements**: [docs/business-requirements/](./business-requirements/)
- **Development Guides**: [docs/guides/](./guides/)
- **Knowledge Base**: [docs/knowledge-base/](./knowledge-base/)
- **Business Model**: [docs/business/business-model.md](./business/business-model.md) · [Business Index](./business/README.md)

- **Code Conventions**: [Backend Conventions](./guides/conventions/backend.md)

---

**Last Updated:** December 29, 2026
