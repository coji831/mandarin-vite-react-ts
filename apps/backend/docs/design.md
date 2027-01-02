---
purpose: "Backend modulith architecture — modules, shared infrastructure, layer responsibilities"
status: active
last-verified: 2026-12-29
covers: activity, ai, assistant, audio, audit, auth, bridge, carryover-weight, characters, chengyu, curriculum-hsk-admin, exam-prep, foundations, goal-router, grammar, health, hsk-goal, mnemonics, observability, phonetic-clusters, pivot, preferences, progress, progression, quick-test, quiz, radicals, readers, release-flags, retrieval, review, session-run, speaking-guardrail, speech-scoring, study, telemetry, tone-gate, words
type: architecture
---

# Backend Design

**Last Updated:** December 29, 2026

## Purpose

Provides a NestJS 11 (Express platform adapter) server for development and production, supporting:

- Text-to-Speech (TTS) generation via Google Cloud TTS
- Quiz sessions and spaced repetition
- User authentication with JWT refresh token rotation
- AI-powered feedback for incorrect quiz answers via Gemini API
- Google Cloud Storage (GCS) caching for audio data

## Architecture

### Modular Monolith Structure

All source files are TypeScript (`.ts`). The `.js` extension in import paths refers to compiled output (Node.js ESM requires file extensions in imports).

```
src/
├── nest/                         ← NestJS 11 shell (Express platform adapter)
│   ├── main.ts                   ← NestJS production entry point (node dist/nest/main.js)
│   ├── app.module.ts             ← Root module — wires feature modules + shared infra
│   └── configure-app.ts          ← Express-adapter config: /api prefix, CORS, body parsers, swagger, error bridge
├── modules/                      ← Business modules (Nest controller + module under each <name>/nest/)
│   ├── activity/                 ← Append-only ActivityEvent event log: strict Zod taxonomy, single non-blocking write path, monthly-partitioned retention, closed-epic emitters (32-1..32-6)
│   ├── ai/                       ← AI seam: IAIGateway (routing + provider fallback + Zod), AICallLog writer + retention, IAIQuota (guest demo meters, breaker), cost snapshot + alerts, GET /v1/ai/cost (34-1..34-11)
│   ├── assistant/                ← Assistant module barrel (framework-agnostic surface); exam-prep reuses its Guardian summary check and quota helpers (Epic 46, Story 46-8)
│   ├── auth/                     ← Simple CRUD (login, register, refresh)
│   ├── audit/                    ← AuditLog append path, pure buildAuditRecord for admin writes (48-2); service code only, no Nest module
│   ├── bridge/                   ← Path-switch bridge: BridgeConfirmService + BridgeRepository; writes PathTransitionEvent inside the confirm transaction (Epic 41)
│   ├── carryover-weight/         ← Single-row CarryoverWeight, GET and PUT /v1/admin/carryover/weight, default 1.0 (48-2)
│   ├── characters/               ← Read-only character detail, phonetic, homophones, search, frequency APIs
│   ├── chengyu/                  ← Read-only idiom reference: search + detail (Prisma)
│   ├── curriculum-hsk-admin/     ← PUT /v1/admin/curriculum/words/:id/hsk-level and /characters/:id/hsk-level, one AuditLog row per write (48-2)
│   ├── exam-prep/                ← Exam-prep module barrel (framework-agnostic surface)
│   ├── foundations/              ← Simple CRUD (pinyin, tones, strokes)
│   ├── goal-router/              ← Goal-based track decision: validate + recompute + write via LearnerTrackService (30-3); public read-only GET /v1/goal-router/preview + deterministic standard_hsk LoopPreview provider (35-13)
│   ├── grammar/                  ← Read-only grammar pattern reference: search + detail (Prisma)
│   ├── health/                   ← Simple (health check)
│   ├── hsk-goal/                 ← Signed-in learner's HSK goal (level 1 or 2): GET and PUT /v1/hsk/goal, one HskGoal row per learner (55-2)
│   ├── mnemonics/                ← AI mnemonic generation (Gemini)
│   ├── observability/            ← Metrics snapshot (/v1/metrics), alert evaluator, client-error capture (/v1/client-errors) (33-4..33-8)
│   ├── phonetic-clusters/        ← DB-driven phonetic cluster browser
│   ├── preferences/              ← Learner display preferences: GET and PUT /v1/preferences/script (49-2)
│   ├── pivot/                    ← Pivot module barrel: the neutral cross-module surface for pivot status (Epic 40, Story 40-5)
│   ├── progress/                 ← Study activity: the one reader of what the learner studied (events, mock exams, reading), read by Today and the speaking guardrail (53-1)
│   ├── progression/              ← Clean Architecture (learner progression)
│   ├── quick-test/               ← Epic 55 quick test: GET /v1/quick-test/questions (public), POST submit and undo (signed-in), marks in SrsCardState (55-6)
│   ├── quiz/                     ← Clean Architecture (strategies/, services/, repositories/)
│   ├── radicals/                 ← Simple CRUD (radical data)
│   ├── readers/                  ← Graded readers: passages, sessions, bookmarks, audio
│   ├── release-flags/            ← FeatureFlag store and API/router evaluation; PUT /v1/admin/flags/:flagKey audited (48-4)
│   ├── retrieval/                ← Retriever seam, its types and the v1 deterministic implementation (Epic 42, Story 42-1); service code only, no Nest module
│   ├── review/                   ← Clean Architecture (SRS review)
│   ├── session-run/              ← The learner's saved daily run: GET, PUT and DELETE /v1/session/run, one SessionRun row per learner (55)
│   ├── speaking-guardrail/       ← Speaking guardrail: weekly speaking target + study budget, GET /v1/speaking/status, POST /v1/speaking/log, GET/PUT /v1/speaking/target, POST /v1/speaking/words (heard and said, 56-2), nudge evaluation + speaking activity events (37)
│   ├── speech-scoring/           ← Scoring seam + fixture scorer (M1), idempotent ToneGateAttempt store, guest attempt budget, POST /v1/speaking/attempts (31-2..31-5)
│   ├── study/                    ← Standard HSK study queue: guarded GET /v1/study/queue, band allocator + AC5 rebalancer, candidate pools (recognition reachability, writing subset, grammar order), PS-02 suppression, confusable interleaving, chunk frames (35-5..35-7)
│   ├── telemetry/                ← Telemetry KPI reports: week-2 retention, pivot, switch and compliance rows behind GET /v1/admin/telemetry/kpis (Epic 47)
│   ├── tone-gate/                ← Shared Pinyin & tone gate: 20 inert drills + status read (29-1/29-4) + POST /v1/tone-gate/attempts orchestrator (31-4)
│   ├── audio/                    ← Audio (TTS) capability: exists-or-synthesize, Redis path index → GCS → Google TTS
│   └── words/                    ← Word + measure-word data APIs
└── shared/
    ├── config/index.ts           ← Centralized env config with validation
    ├── infrastructure/
    │   ├── cache/                ← CacheService + CacheFactory
    │   ├── database/client.ts    ← Prisma client singleton
    │   ├── external/             ← GCSClient, GeminiClient, GoogleTTSClient, GeminiService (T1)
    │   ├── redis/                ← RedisClient + RedisLockManager
    │   ├── security/             ← JwtService, PasswordService, HmacManager
    │   └── storage/              ← GcsFileStore + StorageFactory
    ├── middleware/               ← asyncHandler, authMiddleware, cacheMiddleware, errorHandler
    └── utils/                    ← logger, errorFactory, hashUtils, dateUtils
```

### Layer Responsibilities

| Layer                  | Responsibility                        | Location                                    |
| ---------------------- | ------------------------------------- | ------------------------------------------- |
| **API (Controller)**   | Parse request, call service, respond  | `modules/<name>/nest/`                      |
| **Service / Use-Case** | Business logic, orchestration         | `modules/<name>/services/` or `strategies/` |
| **Repository**         | Data access (via Prisma)              | `modules/<name>/repositories/`              |
| **Infrastructure**     | External APIs, cache, database client | `shared/infrastructure/`                    |

### Key Components

**Modules** (`modules/`):

- Each module self-contains its own `nest/` (Nest controllers + module), `services/` (business logic), `repositories/` (data access), and `__tests__/`
- Modules expose public API via `index.ts` — only services, never internal files
- Quiz module is the largest, with dedicated `strategies/` directory for Clean Architecture

**Shared Infrastructure** (`shared/infrastructure/`):

- `external/GoogleTTSClient.ts` - Google Cloud Text-to-Speech client
- `external/GeminiClient.ts` - Google Gemini API client for AI feedback & examples
- `external/GCSClient.ts` - Google Cloud Storage operations
- `cache/CacheService.ts` - Redis-backed caching with fail-open behavior
- `redis/RedisClient.ts` - Redis connection management
- `redis/RedisLockManager.ts` - Distributed lock for single-flight cache patterns
- `security/JwtService.ts` - JWT creation and verification
- `security/PasswordService.ts` - bcrypt password hashing
- `security/HmacManager.ts` - HMAC signing for cache integrity
- `storage/GcsFileStore.ts` - GCS file operations abstraction
- `storage/StorageFactory.ts` - Per-module GCS storage instance factory

**Middleware** (`shared/middleware/`):

- `asyncHandler.ts` - Async route wrapper with logging and validation
- `authMiddleware.ts` - JWT verification from cookies/headers
- `cacheMiddleware.ts` - Route-level caching
- `errorHandler.ts` - Centralized error handling with request ID propagation

**Configuration** (`shared/config/`):

- `index.ts` - Centralized config with environment variable validation

### Key Features

- **Modular Monolith**: 36 self-contained modules under `modules/`, each owning its domain
- **Dependency Injection**: NestJS `@Module` DI — feature modules declare their controllers/providers and import shared infrastructure via `SharedModule`/`DatabaseModule`; services receive dependencies via constructor injection
- **Fail-Open Caching**: Redis failures degrade gracefully to live API calls
- **Repository Pattern**: All database access through repositories (abstracts Prisma)
- **Error Tracing**: Request IDs propagated through all layers

## Flow Examples

### TTS Audio Generation

1. POST `/api/v1/tts` with `{ text, voice? }`
2. TTS controller validates input and computes cache hash
3. TTS service checks GCS for cached audio (via `GcsFileStore`)
4. If cache miss: calls Google TTS API → uploads to GCS
5. Returns a short-lived signed GCS URL (1h TTL) `{ audioUrl, cached }`

### Quiz Flow

Quiz endpoints now use the strategy-based `QuizAttempt` system (see `apps/backend/src/modules/quiz/`). Each quiz mode (multiple choice, pinyin typing, etc.) is implemented as a pluggable strategy, decoupling question generation from answer evaluation.

Key differences from the legacy session-based system:

- Questions are evaluated immediately via the active strategy
- Spaced repetition updates are handled by the `Review` module
- No Redis-backed session storage; state is managed per-attempt

## Error Handling

- All API requests are assigned a unique `requestId` (via `requestIdMiddleware` in `shared/middleware/`)
- Errors are handled by centralized `errorHandler` middleware (registered last)
- All error responses are structured as:
  ```json
  {
    "code": "ERROR_CODE",
    "message": "Error message",
    "requestId": "..."
  }
  ```
- Domain-specific errors created via `errorFactory.ts` (`shared/utils/`):
  - `validationError()` - 400 Bad Request
  - `ttsError()` - TTS generation failures
  - `authError()` - Authentication failures
  - `notFoundError()` - Resource not found
- Request IDs logged at all layers for traceability
- Prisma errors (P2002, P2025) are mapped to proper HTTP status codes
- See `shared/middleware/errorHandler.ts` and `shared/utils/errorFactory.ts`

## Configuration

### Required Environment Variables

**Database & Auth:**

- `DATABASE_URL`: PostgreSQL connection string (Prisma)
- `JWT_ACCESS_SECRET`: JWT signing secret (min 32 chars)
- `JWT_REFRESH_SECRET`: Refresh token signing secret

**Google Cloud:**

- `GCS_BUCKET_NAME`: Google Cloud Storage bucket for caching
- `TTS_SERVICE_ACCOUNT_JSON`: Service account JSON for TTS
- `GEMINI_API_CREDENTIALS_RAW`: Service account JSON for Gemini API

**Redis (optional):**

- `REDIS_URL`: Redis connection string (cache degrades gracefully if absent)

**Optional:**

- `PORT`: Server port (default: 3001)
- `APP_ORIGIN`: CORS allowed origin (default: `http://localhost:5173`)
- `GEMINI_MODEL`: Model name (default: `models/gemini-3.1-flash-lite`)
- `ENABLE_DETAILED_LOGS`: Enable debug logging (`true`/`false`)

### Service Initialization

Services are bootstrapped by the NestJS 11 shell in `src/nest/` — there is no
hand-rolled `container.ts` composition root:

- `src/nest/main.ts` — production entry (`node dist/nest/main.js`): runs
  `validateConfig()`, then `NestFactory.create(AppModule, { bodyParser: false })`
- `src/nest/app.module.ts` — root module: imports 28 feature modules directly (`modules/pivot` is reached through the progression, readers, study and telemetry modules; `modules/retrieval` has no Nest module) plus
  `SharedModule` (which imports `DatabaseModule`) and `GuardsModule` (auth
  guards); registers the global `AppExceptionFilter` via `APP_FILTER`
- `src/nest/configure-app.ts` — Express-adapter config: `/api` prefix, CORS
  allowlist, body parsers, requestId middleware, per-route rate limiters,
  swagger (`/api-docs`)
- `src/nest/exception.filter.ts` — `mountExpressErrorBridge` installs the
  `{ code, message, requestId }` error envelope last

```ts
// src/nest/main.ts — NestJS composition
const app = await NestFactory.create(AppModule, { bodyParser: false });
configureNestShellApp(app); // /api prefix, CORS, body parsers, requestId, rate limits, swagger
mountExpressErrorBridge(app); // Express error bridge → {code, message, requestId} envelope
await app.listen(config.port, "0.0.0.0");
```

### Cache Paths

Defined in `shared/config/index.ts`. Cache layer with Redis for general caching and GCS for file storage.

## Usage Examples

In the Nest shell there is no manual composition root (`container.ts`) —
services are providers declared by their module and injected via constructor DI.

### Generate TTS Audio

`AudioModule` (`modules/audio/nest/audio.module.ts`) provides `AudioService`
(constructor-injected with `CacheService` + `GCSClient` + `GoogleTTSClient`)
and exports it for cross-module DI (e.g. `ReadersModule`):

```typescript
// AudioNestController — POST /v1/tts (@UseGuards(OptionalAuthGuard), @HttpCode(200))
const { text, voice } = body ?? {}; // voice defaults via audioConfig.voiceDefault
return this.audioService.getTtsUrl(text, voice); // { audioUrl, cached }
```

### Submit Quiz Attempt

`QuizModule` provides `QuizService` (constructor-injected with `QuizRepository`

- `ProgressionService` via `forwardRef`), consumed by `QuizNestController`:

```typescript
// QuizNestController — POST /v1/quiz/attempts/:id/answers
const answer = await this.quizService.submitAnswer(id, body);
// Registered user → persisted; guest → session-local mock answer
```

### Get AI Feedback

The AI-feedback handler (formerly Express `api/aiFeedbackRoutes.ts`) now lives
on `QuizNestController` (`POST /v1/quiz/feedback`, `@UseGuards(RequireAuthGuard)`),
which injects `GeminiService` (provided by `SharedModule`):

```typescript
const prompt = buildFeedbackPrompt({ wordId, userAnswer, correctAnswer, questionType });
const explanation = await this.geminiService.generateText(prompt, { timeout: 5000 });
// Returns: { explanation, errorType: "ai_feedback" }
```
