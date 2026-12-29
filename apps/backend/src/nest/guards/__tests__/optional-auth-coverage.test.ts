/**
 * @file apps/backend/src/nest/guards/__tests__/optional-auth-coverage.test.ts
 * @description Story 25-1 (P0-1 Guest Isolation) — the EXECUTABLE inventory of
 * every `OptionalAuthGuard` route and every optional-`userId` signature.
 *
 * P0-1 is the class of bug where `where: { userId: undefined }` is silently
 * dropped by Prisma, turning a per-user read into a cross-tenant one. The
 * 2026-10-27 audit proved no `optionalAuth` route can reach `srsCardState`
 * today — but a prose list rots the moment someone adds a route. This test is
 * the anti-rot mechanism: it STATICALLY scans the source and fails unless the
 * discovered set EQUALS the reviewed table below.
 *
 * Scans (no Nest bootstrap, no DB — pure filesystem):
 *   1. EVERY `*.controller.ts` under `src/modules/**` **or** `src/nest/**` (path
 *      is irrelevant — discovery is by filename) for handlers decorated with
 *      `@UseGuards(OptionalAuthGuard)` → must equal `OPTIONAL_AUTH_ROUTES`
 *      (one row per route: verb + path, controller method, guest behaviour,
 *      repositories/services reached).
 *   2. EVERY non-test `.ts` file under `src/modules/**` — every layer, not just
 *      `repositories/` and `services/` — for optional-`userId` parameters
 *      (`userId: string | undefined`, `userId?: string`,
 *      `userId: string | null`, and the `_userId?: string` spelling) → must
 *      equal `OPTIONAL_USER_ID_SIGNATURES`
 *      (each with a disposition + the live source line that proves it).
 *      Strategies, factories and type contracts are all in scope; a signature
 *      that is not a call-facing parameter must appear in
 *      `OPTIONAL_USER_ID_EXCLUSIONS` with its structural reason.
 *   3. A plain-text sweep of the same files backstops (2): it finds the shape
 *      in ANY syntactic position, so a form the parameter patterns do not
 *      know about fails the inventory instead of going quietly unclassified.
 *   4. Every `prisma.srsCardState` reference lives either in the review
 *      repository (whose controllers mount NO `OptionalAuthGuard`) or in the
 *      guarded study repository whose guest path short-circuits before any
 *      repository read (`StudyQueueService` guest branch, reviewed in
 *      `OPTIONAL_AUTH_ROUTES` as "no SRS read") — the structural reason a
 *      guest cannot reach SRS state.
 *
 * ## Adding a route (the point of this file)
 * A new `@UseGuards(OptionalAuthGuard)` handler MUST be added to
 * `OPTIONAL_AUTH_ROUTES` with its guest behaviour ("what does a caller with
 * `req.userId === undefined` get?") and the repositories/services it reaches.
 * If that route's guest path threads an optional `userId` into any module file
 * (repository, service, strategy, factory), add a row to
 * `OPTIONAL_USER_ID_SIGNATURES` too. The failure message
 * says exactly this — a new guest-reachable read cannot slip in unlisted.
 *
 * Story 25-1: P0-1 Guest Isolation — repository-level SRS rejection.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";

// ── Roots ──────────────────────────────────────────────────────────────────

/** `apps/backend` — this file lives at `src/nest/guards/__tests__/`. */
const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const MODULES_ROOT = path.join(BACKEND_ROOT, "src", "modules");
/** The Nest shell — scanned for controllers too (a shell-level controller is legal). */
const NEST_ROOT = path.join(BACKEND_ROOT, "src", "nest");

// ── The reviewed table (source of truth) ───────────────────────────────────

/**
 * One row per handler decorated with `@UseGuards(OptionalAuthGuard)`.
 * Paths are the `ROUTE_PATTERNS` form (the shell mounts them under `/api`).
 */
interface OptionalAuthRouteRow {
  /** HTTP verb, upper case. */
  verb: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Full Nest route path, e.g. `/v1/mnemonics/:character`. */
  path: string;
  /** `<controller file>#<handler method>` — exactly as the scanner reports it. */
  handler: string;
  /** What a caller with `req.userId === undefined` receives. */
  guestBehaviour: string;
  /** Repositories/services the guest path actually reaches. */
  reaches: string;
}

const OPTIONAL_AUTH_ROUTES: OptionalAuthRouteRow[] = [
  {
    verb: "POST",
    path: "/v1/assistant/explain",
    handler: "src/modules/assistant/nest/assistant-nest.controller.ts#explain",
    guestBehaviour:
      "cache, curated and shared-row hits return with no quota and no vendor call; a miss generates under the L5 demo quota (`IAIQuota.consume` keyed by `guestKey`, not reads-only, AC5)",
    reaches:
      "ExplainService.explain → ExplainCacheRepository.findByKey / insertGenerated, ExplainSubjectRepository.findSubject, DeterministicRetriever → WordContentRepository, IAIQuota.consume, IAIGateway.generate (no userId read; guest actor carries `guestKey` only)",
  },
  {
    verb: "POST",
    path: "/v1/assistant/turns",
    handler: "src/modules/assistant/nest/assistant-turns.controller.ts#startTurn",
    guestBehaviour:
      "starts a turn for any caller (Story 43-01 transport skeleton): no quota is enforced yet (43-03 adds the guest cap); the caller's `userId` or guest key is read only to scope the session memory key (43-02)",
    reaches:
      "AssistantTurnService.startTurn → ConversationMemoryStore (Redis list keyed by owner, in-memory fallback), TurnEventBuffer (Redis list, in-memory fallback) and the fake AssistantModelAdapter (no model call); the learner-context read (43-04) runs only for a registered owner (LearnerContextBuilder returns the empty snapshot for a guest before any read) → LearnerContextRepository → StudyQueueRepository.findLearnerSrsRows (the SRS read, reviewed in the study repository)",
  },
  {
    verb: "POST",
    path: "/v1/assistant/generate/content",
    handler: "src/modules/assistant/nest/assistant-nest.controller.ts#generateContent",
    guestBehaviour:
      "no studied set for a guest (StudiedSetLoader returns the empty set without a read), so the route refuses `STUDIED_SET_EMPTY` (409) before any model call or quota charge; a registered learner's studied set is read by user id only",
    reaches:
      "GenerateContentService.generate → StudiedSetLoader.load → LearnerContextRepository.listStudyRows (user id only), ContentGuardian with WordContentRepository / GrammarContentRepository, IAIQuota.state / consume (feature `made_for_you`, guest key or user id), IAIGateway.generate (task `made_for_you`)",
  },
  {
    verb: "GET",
    path: "/v1/assistant/daily-plan",
    handler: "src/modules/assistant/nest/assistant-nest.controller.ts#dailyPlan",
    guestBehaviour:
      "rule-only plan: no studied set and no due rows for a guest, so the tasks are empty and summaryText is null; the handler makes no model call, no quota call and no cache write",
    reaches:
      "DailyPlanService.getPlan → StudiedSetLoader.load and ReviewRepository.countDue (registered owner only) and DailyPlanWordPoolRepository.findHsk12WordIds; a non-empty plan reads CacheService (contentPlan:<userId>:<utcDay>) and, on a miss, IAIQuota.state / consume (feature daily_plan_summary) and IAIGateway.generate (task daily_plan_summary)",
  },
  {
    verb: "GET",
    path: "/v1/assistant/daily-steps",
    handler: "src/modules/assistant/nest/assistant-nest.controller.ts#dailyStepList",
    guestBehaviour:
      "empty step list: a guest has no studied set and no due rows, so the handler makes no read and returns { steps: [], totalEstimateMinutes: 0 }",
    reaches:
      "DailyStepListService.getStepList → StudiedSetLoader.load, ReviewRepository.countDue (registered owner only) and DailyPlanWordPoolRepository.findHsk12WordIds; no model call, no quota call and no cache write",
  },
  {
    verb: "GET",
    path: "/v1/mnemonics/:character",
    handler: "src/modules/mnemonics/nest/mnemonics-nest.controller.ts#getMnemonic",
    guestBehaviour:
      "4-step lookup skips step 1 (user-edited): shared cache → shared AI story → pictograph note, else `{ mnemonic: null }` — never another user's edited story",
    reaches:
      "MnemonicsService.getMnemonic → MnemonicsRepository.findAnyByCharacter + getCharacterByGlyph (findByCharacterAndUser NOT reached — MnemonicsService.ts:61)",
  },
  {
    verb: "GET",
    path: "/v1/progression/foundation-progress",
    handler: "src/modules/progression/nest/progression-nest.controller.ts#getFoundationProgress",
    guestBehaviour: "`[]` — short-circuits before the service (`if (!userId) return []`)",
    reaches: "none (no repository read)",
  },
  {
    verb: "GET",
    path: "/v1/progression/phase-gate",
    handler: "src/modules/progression/nest/progression-nest.controller.ts#getPhaseGate",
    guestBehaviour: "`createGuestPhaseGate()` → `{ currentPhase: 1, isGuest: true }`",
    reaches: "none (no repository read)",
  },
  {
    verb: "GET",
    path: "/v1/progression/gates",
    handler: "src/modules/progression/nest/progression-nest.controller.ts#getGates",
    guestBehaviour: "hand-written Phase-1-only gate literal — all three gates `passed: false`",
    reaches: "none (no repository read)",
  },
  {
    verb: "GET",
    path: "/v1/progression/radical-progress",
    handler: "src/modules/progression/nest/progression-nest.controller.ts#getRadicalProgress",
    guestBehaviour: "`[]` — short-circuits before the service (`if (!userId) return []`)",
    reaches: "none (no repository read)",
  },
  {
    verb: "POST",
    path: "/v1/tts",
    handler: "src/modules/audio/nest/audio-nest.controller.ts#getTtsAudio",
    guestBehaviour:
      "cache hit: identical cache-first signed URL `{ audioUrl, cached: true }` (no quota consume, no log, no charge); cache miss: guest TTS meter (2 generated calls/day) via `IAIQuota.consume` — denial 429 `QUOTA_EXHAUSTED` / `AI_CACHE_ONLY` before the vendor call",
    reaches:
      "AudioService.getTtsUrl → AudioSynthesizer/AudioPathCache (GCS exists-check) → IAIQuota.consume(tts) + AICallLogWriter.record(tts) on cache miss (no per-user read; guest hash attribution)",
  },
  {
    verb: "POST",
    path: "/v1/exam-prep/mocks/start",
    handler: "src/modules/exam-prep/nest/exam-prep-nest.controller.ts#start",
    guestBehaviour:
      "assembles the mock from the authored item pool and returns it; the handler reads no `req.userId` and writes nothing (Story 48-2: the guard only refuses an ADMIN-role token)",
    reaches: "ExamMockService.startMock → ExamItemRepository (authored pool, no per-user read)",
  },
  {
    verb: "POST",
    path: "/v1/exam-prep/mocks/submit",
    handler: "src/modules/exam-prep/nest/exam-prep-nest.controller.ts#submit",
    guestBehaviour:
      "scored and returned with `persistence: { saved: false, retryable: false }`; nothing is written (no guest-keyed store, Story 46-5)",
    reaches:
      "ExamMockService.submitMock → ExamItemRepository (authored word pool, no per-user read); the controller skips ExamAttemptService when `req.userId` is undefined",
  },
  {
    verb: "POST",
    path: "/v1/exam-prep/predictions",
    handler: "src/modules/exam-prep/nest/exam-prep-nest.controller.ts#predict",
    guestBehaviour:
      "predicted from the session-local `attempts` in the request body; nothing is read or written for a guest (Story 46-6)",
    reaches:
      "predictScores (pure); for a signed-in learner ExamAttemptService.predict, then ExamAttemptRepository.listByUser keyed by `req.userId`",
  },
  {
    verb: "POST",
    path: "/v1/exam-prep/summaries",
    handler: "src/modules/exam-prep/nest/exam-prep-nest.controller.ts#summarize",
    guestBehaviour:
      "deterministic template summary; no quota call and no model call for a guest (Story 46-8)",
    reaches:
      "ExamMockService.submitMock (authored pool), then ExamSummaryService: IAIQuota.state/consume and AI_GATEWAY keyed by `req.userId` for a signed-in learner only",
  },
  {
    verb: "POST",
    path: "/v1/quiz/attempts",
    handler: "src/modules/quiz/nest/quiz-nest.controller.ts#createQuizAttempt",
    guestBehaviour: "session-local mock attempt (201, `userId: null`, no persistence, no tracking)",
    reaches: "none (guest branch returns before QuizService)",
  },
  {
    verb: "POST",
    path: "/v1/quiz/attempts/:id/answers",
    handler: "src/modules/quiz/nest/quiz-nest.controller.ts#submitAnswer",
    guestBehaviour:
      "session-local mock answer (correctness computed in the controller, no persistence)",
    reaches: "none (guest branch returns before QuizService)",
  },
  {
    verb: "PUT",
    path: "/v1/quiz/attempts/:id/complete",
    handler: "src/modules/quiz/nest/quiz-nest.controller.ts#completeQuizAttempt",
    guestBehaviour:
      "session-local mock completion `{ totalScore: 0, maxScore: 0, passed: false, accuracy: 0 }`",
    reaches: "none (guest branch returns before QuizService)",
  },
  {
    verb: "GET",
    path: "/v1/quiz/questions",
    handler: "src/modules/quiz/nest/quiz-nest.controller.ts#getQuestions",
    guestBehaviour: "public strategy question pool (shuffled) — `req.userId` never read",
    reaches:
      "QuizService.generateQuestions → registered strategy (shared content, no per-user read)",
  },
  {
    verb: "GET",
    path: "/v1/quiz/config",
    handler: "src/modules/quiz/nest/quiz-nest.controller.ts#getConfig",
    guestBehaviour: "public strategy metadata — `req.userId` never read",
    reaches: "QuizService.getQuizConfig (static strategy config)",
  },
  {
    verb: "GET",
    path: "/v1/quiz/sandhi-drill/questions",
    handler: "src/modules/quiz/nest/sandhi-drill-nest.controller.ts#getQuestions",
    guestBehaviour: "public sandhi drill pool — `req.userId` never read",
    reaches: "SandhiDrillService.generateQuestions → Word table (shared content)",
  },
  {
    verb: "GET",
    path: "/v1/tone-gate/status",
    handler: "src/modules/tone-gate/nest/tone-gate-nest.controller.ts#getStatus",
    guestBehaviour:
      "`{ passed: false }` unless the server-signed HttpOnly `toneGateToken` cookie verifies; registered callers read `PhaseGate.toneGatePassed`",
    reaches:
      "ToneGateService.getStatusForRegisteredUser → ToneGatePassRepository.isToneGatePassed (registered branch only); guest branch verifies the cookie with no DB read",
  },
  {
    verb: "POST",
    path: "/v1/speaking/attempts",
    handler: "src/modules/speech-scoring/nest/speaking-attempts-nest.controller.ts#submitAttempt",
    guestBehaviour:
      'guest scoring keyed by the signed `toneGateGuest` cookie (`ownerKey: "guest:<guestId>"`, minted when absent) under the 3+3 daily quota — over quota returns `self_check` with 0 scoring calls',
    reaches:
      "SpeakingAttemptsService.submitSpeakingAttempt → GuestAttemptBudgetService (ScoringAttemptRepository counted rows) → ScoringIdempotencyService (ToneGateAttempt store) → SpeechScoringService → TONE_SCORER seam",
  },
  {
    verb: "POST",
    path: "/v1/tone-gate/attempts",
    handler: "src/modules/tone-gate/nest/tone-gate-attempts-nest.controller.ts#submitAttempt",
    guestBehaviour:
      'guest scoring through the 31-4 gate orchestrator keyed by the signed `toneGateGuest` cookie (`ownerKey: "guest:<guestId>"`); 3 scored attempts/day per guest, the 4th returns `self_check` with 0 scoring calls; a guest pass sets the HttpOnly `toneGateToken` cookie (never on in_progress/retry/self_check/error)',
    reaches:
      "ToneGateOrchestrator → GuestAttemptBudgetService (ScoringAttemptRepository scored gate attempts) + SpeechScoringService → TONE_SCORER seam; ScoringIdempotencyService → ToneGateAttempt store; ToneGateRepository.markToneGatePassed (registered) + ToneGateTokenService.signToken (guest, on pass)",
  },
  {
    verb: "GET",
    path: "/v1/study/queue",
    handler: "src/modules/study/nest/study-nest.controller.ts#getQueue",
    guestBehaviour:
      "open to guests (no tone-gate lock, Epic 52 / Story 52-1): 200 `activeTrack: null` with empty `bands`/`blocks` and `degraded: false` — no SRS read, no fabrication",
    reaches:
      "none for guests (StudyQueueService short-circuits to the composer's guest branch); StudyQueueRepository.findLearnerProfile is reached only for registered callers",
  },
  {
    verb: "GET",
    path: "/v1/readers/passages",
    handler: "src/modules/readers/nest/readers-nest.controller.ts#listPassages",
    guestBehaviour:
      "shared passages only (`generatedById` is null), filtered by `hskLevel`; another user's generated passage is never listed (identity fix, Epic 39)",
    reaches:
      "ReadersService.listPassages → ReadersRepository.findPassages(hskLevel, userId) → visibilityWhere (shared, or the caller's own when signed in)",
  },
  {
    verb: "GET",
    path: "/v1/readers/passages/:id",
    handler: "src/modules/readers/nest/readers-nest.controller.ts#getPassage",
    guestBehaviour:
      "passage + segments + HSK profile; `knownWordIds === undefined` (no per-word known status); `mode` is `pinyin_assisted` with `pillEligible: false` on every token and no SRS or track read (Epic 39 / 39-2)",
    reaches:
      "ReadersService.getPassage → ReadersRepository.findPassageById + incrementAccessCount; computeKnownWordIds skipped; buildPassageView → resolveRenderState returns at its `if (!userId)` guard before LearnerTrackService.getTrack, PivotSignal and ReadersRepository.findAudioSpokenWordEvidence (signed-in only)",
  },
  {
    verb: "GET",
    path: "/v1/readers/words/:glyph",
    handler: "src/modules/readers/nest/readers-nest.controller.ts#getWord",
    guestBehaviour:
      "word lookup: pinyin, tone numbers, gloss and word id; `saveDimension` is `null` and the learner track is never read (no SRS read, no track read)",
    reaches:
      "ReadersService.lookupWord → ReadersRepository.findWordByGlyph (word table, no identity predicate); the `userId` guard skips LearnerTrackService.getTrack",
  },
  {
    verb: "GET",
    path: "/v1/bridge/carryover",
    handler: "src/modules/bridge/nest/bridge-nest.controller.ts#carryover",
    guestBehaviour:
      "`{ carryover: null }` (200) with no read and no service call when `req.userId === undefined`; read-only, never writes or changes the track (Epic 41 / 41-7 prerequisite)",
    reaches:
      "guest: none (the controller returns before BridgeCarryoverService). Signed-in: BridgeCarryoverService.read → BridgeRepository.listLearnerRows (srsCardState, the caller's rows only) + loadCatalog; computeCarryover (pure); no transaction, no write",
  },
  {
    verb: "GET",
    path: "/v1/bridge/queue",
    handler: "src/modules/bridge/nest/bridge-nest.controller.ts#queue",
    guestBehaviour:
      "`{ queue: null }` (200) with no read and no service call when `req.userId === undefined`; read-only, never writes or changes the track (Epic 41 / 41-8 prerequisite)",
    reaches:
      "guest: none (the controller returns before BridgeQueueService). Signed-in: BridgeQueueService.read → BridgeRepository.findLatestTransitionWithItems (path_transition_events and bridge_queue_items, the caller's rows only); no srsCardState read, no transaction, no write",
  },
  {
    verb: "POST",
    path: "/v1/bridge/confirm",
    handler: "src/modules/bridge/nest/bridge-nest.controller.ts#confirm",
    guestBehaviour:
      "`{ transition: null, replayed: false }` (200) with no write and no service call when `req.userId === undefined`; a missing or invalid `Idempotency-Key` is 400 before the guest check",
    reaches:
      "guest: none (the controller returns before BridgeConfirmService). Signed-in: BridgeConfirmService.confirm → BridgeRepository.findTransition (replay) → on first confirm, BridgeRepository.listLearnerRows (srsCardState, the caller's rows only) + loadCatalog, then one transaction: LearnerTrackService.setTrack (bridge) + PathTransitionEvent + BridgeQueueItem writes (Epic 41 / 41-4)",
  },
  {
    verb: "POST",
    path: "/v1/bridge/items/:bridge_item_id/complete",
    handler: "src/modules/bridge/nest/bridge-nest.controller.ts#complete",
    guestBehaviour:
      "`{ item: null }` (200) with no write and no service call when `req.userId === undefined`; a malformed `bridge_item_id` is 400 before the guest check",
    reaches:
      "guest: none (the controller returns before BridgeItemCompleteService). Signed-in: BridgeItemCompleteService.complete → BridgeRepository.findBridgeItem (scoped to the caller's user_id) → on a locked Tier 2 item only, BridgeRepository.listLearnerRows (srsCardState, the caller's rows) for the digital_recognition check → BridgeRepository.markBridgeItemCompleted (Epic 41 / 41-5)",
  },
  {
    verb: "GET",
    path: "/v1/readers/recommendations",
    handler: "src/modules/readers/nest/readers-nest.controller.ts#getRecommendations",
    guestBehaviour:
      "empty `data` array (200) with no service call, so no SRS read, no passage read and no segmentation; a signed-in caller with no studied word also gets an empty list",
    reaches:
      "guest: none (the controller returns before ReadersService). Signed-in: ReadersService.recommendPassages → ReadersRepository.findStudiedWordRows (srsCardState, word rows for the caller only) → shared getStudiedSet; then ReadersRepository.findPassages and the passage segment cache, only when the studied set is non-empty (Epic 39 / 39-6)",
  },
  {
    verb: "POST",
    path: "/v1/readers/passages/:id/audio",
    handler: "src/modules/readers/nest/readers-nest.controller.ts#getPassageAudio",
    guestBehaviour:
      'per-sentence GCS/TTS audio URLs (cache-first free); cache-miss synthesis charges the guest TTS meter once per request (`Idempotency-Key` = request id) — a quota denial (429 `QUOTA_EXHAUSTED` / `AI_CACHE_ONLY`) fails the whole request (never a 500; non-quota sentence failures still degrade per-sentence to `source: "failed"`)',
    reaches:
      "ReadersService.getPassageAudio → ReadersAudioService → AudioSynthesizer (GCS exists-check) → IAIQuota.consume(tts) + AICallLogWriter.record(tts) on cache miss (no per-user read)",
  },
  {
    verb: "GET",
    path: "/v1/progression/pivot-status",
    handler: "src/modules/progression/nest/progression-nest.controller.ts#getPivotStatus",
    guestBehaviour:
      "empty status (`pivoted: false`, `track: null`, `masteredSpoken: 0`, empty readiness) — `PivotStatusService.getStatusForRequest` evaluates the flag for a null userId, then `getStatus` returns before any read",
    reaches:
      "signed-in only: ProgressionRepository.findPhaseGateByUser, ReadersRepository.findAudioSpokenWordEvidence and ActivityService.countRevealTapsSince (all reads, no write)",
  },
];

/**
 * One row per optional-`userId` DECLARATION that accepts an absent identity —
 * implementation parameters (repository, service, strategy) and the type
 * contracts that restate them. A contract row cites the implementation that
 * carries the behaviour: an interface cannot leak on its own, but it is what a
 * future implementation will be written against, so it is inventoried too.
 *
 * - `structural-reject` — the callee returns empty/0 BEFORE any Prisma call.
 * - `guarded-unreachable` — an absent identity never reaches the callee
 *   (a guard line or an `if (userId)` wrap above it makes it unreachable).
 * - `guest-safe-no-user-scope` — guest-reachable, and the `undefined` path
 *   either skips the identity-scoped step or feeds a query with NO identity
 *   predicate: the userId can steer the result but never widen a query into
 *   another user's rows. A parameter that is never read at all (dead identity
 *   plumbing, `_userId`) is the strongest case of this class.
 */
type OptionalUserIdDisposition =
  | `structural-reject:${string}`
  | `guarded-unreachable:${string}`
  | `guest-safe-no-user-scope:${string}`;

interface OptionalUserIdRow {
  /**
   * `<file>#<method>` of the function that declares the optional `userId`. Keyed by
   * method name, not line, so an unrelated edit above the method does not break the row.
   */
  declaresIn: string;
  /** Literal (whitespace-normalized) declaration text asserted inside `declaresIn`. */
  declares: string;
  /**
   * `<kind>:<file>#<method>` — the method whose body (or decorator run) justifies the
   * disposition. The `evidence` literal must appear inside that method.
   */
  disposition: OptionalUserIdDisposition;
  /** Literal source snippet asserted inside the disposition's method. */
  evidence: string;
}

const OPTIONAL_USER_ID_SIGNATURES: OptionalUserIdRow[] = [
  {
    // UserSrsParams read path (Epic 45 / 45-03): a guest gets DEFAULT_PARAMS before any Prisma call.
    declaresIn: "src/modules/review/repositories/UserSrsParamsRepository.ts#findParams",
    declares: "userId: string | undefined",
    disposition:
      "guest-safe-no-user-scope:src/modules/review/repositories/UserSrsParamsRepository.ts#findParams",
    evidence: "if (!userId) {",
  },
  {
    // UserSrsParams write guard (Epic 45 / 45-03): an absent userId throws before any Prisma call.
    declaresIn: "src/modules/review/repositories/UserSrsParamsRepository.ts#requireUserId",
    declares: "userId: string | undefined",
    disposition:
      "guest-safe-no-user-scope:src/modules/review/repositories/UserSrsParamsRepository.ts#requireUserId",
    evidence: "if (!userId) {",
  },
  {
    declaresIn: "src/modules/review/repositories/ReviewRepository.ts#findByUserAndTypes",
    declares: "userId: string | undefined",
    disposition:
      "structural-reject:src/modules/review/repositories/ReviewRepository.ts#findByUserAndTypes",
    evidence: "if (userId === undefined) {",
  },
  {
    declaresIn: "src/modules/review/repositories/ReviewRepository.ts#countDue",
    declares: "userId: string | undefined",
    disposition: "structural-reject:src/modules/review/repositories/ReviewRepository.ts#countDue",
    evidence: "if (userId === undefined) {",
  },
  {
    // Contract mirror of `ReviewRepository.findByUserAndTypes` — the interface
    // declares the shape, the implementation carries (and rejects) it.
    declaresIn: "src/modules/review/types/review.ts#findByUserAndTypes",
    declares: "userId: string | undefined",
    disposition:
      "structural-reject:src/modules/review/repositories/ReviewRepository.ts#findByUserAndTypes",
    evidence: "if (userId === undefined) {",
  },
  {
    // Contract mirror of `ReviewRepository.countDue`.
    declaresIn: "src/modules/review/types/review.ts#countDue",
    declares: "userId: string | undefined",
    disposition: "structural-reject:src/modules/review/repositories/ReviewRepository.ts#countDue",
    evidence: "if (userId === undefined) {",
  },
  {
    declaresIn: "src/modules/mnemonics/repositories/MnemonicsRepository.ts#findByCharacterAndUser",
    declares: "userId: string | null",
    disposition:
      "guarded-unreachable:src/modules/mnemonics/services/MnemonicsService.ts#getMnemonic",
    evidence: "if (userId) {",
  },
  {
    declaresIn: "src/modules/mnemonics/repositories/MnemonicsRepository.ts#upsert",
    declares: "userId: string | null",
    disposition:
      "guarded-unreachable:src/modules/mnemonics/nest/mnemonics-nest.controller.ts#generateMnemonic",
    evidence: "@UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)",
  },
  {
    // Contract mirror of `MnemonicsRepository.findByCharacterAndUser`.
    declaresIn: "src/modules/mnemonics/types/mnemonics.ts#findByCharacterAndUser",
    declares: "userId: string | null",
    disposition:
      "guarded-unreachable:src/modules/mnemonics/services/MnemonicsService.ts#getMnemonic",
    evidence: "if (userId) {",
  },
  {
    // Contract mirror of `MnemonicsRepository.upsert` (write path).
    declaresIn: "src/modules/mnemonics/types/mnemonics.ts#upsert",
    declares: "userId: string | null",
    disposition:
      "guarded-unreachable:src/modules/mnemonics/nest/mnemonics-nest.controller.ts#generateMnemonic",
    evidence: "@UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)",
  },
  {
    // Contract mirror of `MnemonicsService.getMnemonic`.
    declaresIn: "src/modules/mnemonics/types/mnemonics.ts#getMnemonic",
    declares: "userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/mnemonics/services/MnemonicsService.ts#getMnemonic",
    evidence: "if (userId) {",
  },
  {
    declaresIn: "src/modules/mnemonics/services/MnemonicsService.ts#getMnemonic",
    declares: "userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/mnemonics/services/MnemonicsService.ts#getMnemonic",
    evidence: "if (userId) {",
  },
  {
    // listPassages: the identity is passed to the repository, which applies the
    // shared-or-own predicate in the query. A guest (undefined) reads shared rows only.
    declaresIn: "src/modules/readers/services/ReadersService.ts#listPassages",
    declares: "userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/readers/services/ReadersService.ts#listPassages",
    evidence: "const passages = await this.repository.findPassages(hskLevel, userId);",
  },
  {
    // The visibility predicate (identity fix, Epic 39): shared rows only without a userId,
    // shared or the caller's own rows with one.
    declaresIn: "src/modules/readers/repositories/ReadersRepository.ts#visibilityWhere",
    declares: "userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/readers/repositories/ReadersRepository.ts#visibilityWhere",
    evidence: "if (userId === undefined) {",
  },
  {
    declaresIn: "src/modules/readers/repositories/ReadersRepository.ts#findPassages",
    declares: "userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/readers/repositories/ReadersRepository.ts#findPassages",
    evidence: "visibilityWhere(userId)",
  },
  {
    declaresIn: "src/modules/readers/repositories/ReadersRepository.ts#findPassageById",
    declares: "userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/readers/repositories/ReadersRepository.ts#findPassageById",
    evidence: "visibilityWhere(userId)",
  },
  {
    declaresIn: "src/modules/readers/services/ReadersService.ts#getRawPassage",
    declares: "userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/readers/services/ReadersService.ts#getRawPassage",
    evidence: "this.repository.findPassageById(id, userId)",
  },
  {
    declaresIn: "src/modules/readers/services/ReadersService.ts#getPassageAudio",
    declares: "userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/readers/services/ReadersService.ts#getPassageAudio",
    evidence: "this.repository.findPassageById(id, userId)",
  },
  {
    declaresIn: "src/modules/readers/services/ReadersService.ts#selectPassageForGate",
    declares: "userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/readers/services/ReadersService.ts#selectPassageForGate",
    evidence: "this.repository.findPassages(hskLevel, userId)",
  },
  {
    declaresIn: "src/modules/readers/services/ReadersService.ts#getPassage",
    declares: "userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/readers/services/ReadersService.ts#getPassage",
    evidence: "const knownWordIds = userId ?",
  },
  {
    // resolveRenderState: the mastery and track reads sit after the guest guard, so an
    // absent identity never reaches the srsCardState read (Epic 39 / Story 39-2).
    declaresIn: "src/modules/readers/services/ReadersService.ts#resolveRenderState",
    declares: "userId?: string",
    disposition:
      "guarded-unreachable:src/modules/readers/services/ReadersService.ts#resolveRenderState",
    evidence: "if (!userId) {",
  },
  {
    // buildPassageView forwards its identity to resolveRenderState only; the guard above
    // makes the identity-scoped SRS read unreachable for a guest.
    declaresIn: "src/modules/readers/services/ReadersService.ts#buildPassageView",
    declares: "userId?: string",
    disposition:
      "guarded-unreachable:src/modules/readers/services/ReadersService.ts#resolveRenderState",
    evidence: "if (!userId) {",
  },
  {
    // lookupWord: a guest skips the learner-track read. The only identity use is the
    // ternary on the saveDimension line, so the track service never sees an absent userId.
    declaresIn: "src/modules/readers/services/ReadersService.ts#lookupWord",
    declares: "userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/readers/services/ReadersService.ts#lookupWord",
    evidence: "const saveDimension = userId",
  },
  {
    // Quiz strategies: the parameter is dead (`_userId`, never read). The only
    // read in the body is shared content with no identity predicate, and its
    // only caller never supplies an identity (see the `quiz/types/quiz.ts` row).
    declaresIn: "src/modules/quiz/strategies/AudioToPinyinAndToneStrategy.ts#generateQuestions",
    declares: "_userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/quiz/strategies/AudioToPinyinAndToneStrategy.ts#generateQuestions",
    evidence: "prisma.pinyinSyllable.findMany({",
  },
  {
    declaresIn: "src/modules/quiz/strategies/ImeSimulatorStrategy.ts#generateQuestions",
    declares: "_userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/quiz/strategies/ImeSimulatorStrategy.ts#generateQuestions",
    evidence: "prisma.radical.findMany({",
  },
  {
    declaresIn: "src/modules/quiz/strategies/QualificationQuizStrategy.ts#generateQuestions",
    declares: "userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/quiz/strategies/QualificationQuizStrategy.ts#generateQuestions",
    evidence: "prisma.character.findMany({",
  },
  {
    // No user query: the generator's only input is the passage record (the
    // userId parameter is dead, never read).
    declaresIn: "src/modules/quiz/strategies/ComprehensionQuizStrategy.ts#generateQuestions",
    declares: "userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/quiz/strategies/ComprehensionQuizStrategy.ts#sentences",
    evidence: "const sentences = (passage.content?.sentences ?? []).filter(",
  },
  {
    // Epic 26 practice formats (AC4). Each generator reads SHARED corpus content
    // only — `_userId` is accepted to satisfy `QuizStrategy.generateQuestions`
    // and is never read, never threaded into a where-clause. Story 26-7 added the
    // curated-bank queries below; both read `metadata`, never a user scope.
    declaresIn: "src/modules/quiz/strategies/ClozeStrategy.ts#generateQuestions",
    declares: "_userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/quiz/strategies/ClozeStrategy.ts#generateQuestions",
    evidence: "prisma.grammarPattern.findMany({",
  },
  {
    declaresIn: "src/modules/quiz/strategies/SentenceBuildingStrategy.ts#generateQuestions",
    declares: "_userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/quiz/strategies/SentenceBuildingStrategy.ts#generateQuestions",
    evidence: "prisma.grammarPattern.findMany({",
  },
  {
    declaresIn: "src/modules/quiz/strategies/ListeningDictationStrategy.ts#generateQuestions",
    declares: "_userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/quiz/strategies/ListeningDictationStrategy.ts#generateQuestions",
    evidence: "const bankRows = await prisma.character.findMany({",
  },
  {
    declaresIn: "src/modules/quiz/strategies/ToneJudgmentStrategy.ts#generateQuestions",
    declares: "_userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/quiz/strategies/ToneJudgmentStrategy.ts#generateQuestions",
    evidence: "prisma.tonePair.findMany({",
  },
  {
    // Contract mirror of every `generateQuestions` strategy — cited at the one
    // dispatch site, which passes NO identity (`generateQuestions(/*userId*/)`).
    declaresIn: "src/modules/quiz/types/quiz.ts#generateQuestions",
    declares: "userId?: string",
    disposition:
      "guest-safe-no-user-scope:src/modules/quiz/services/QuizService.ts#generateQuestions",
    evidence: "await strategy.generateQuestions(/*userId*/);",
  },
  {
    declaresIn: "src/modules/pivot/services/pivotStatus.ts#isPivotReached",
    declares: "userId: string | null",
    disposition:
      "guest-safe-no-user-scope:src/modules/pivot/services/pivotStatus.ts#isPivotReached",
    evidence: "if (!userId) return false;",
  },
  {
    declaresIn: "src/modules/pivot/services/pivotStatus.ts#getStatus",
    declares: "userId: string | null",
    disposition: "guest-safe-no-user-scope:src/modules/pivot/services/pivotStatus.ts#getStatus",
    evidence: "if (!userId) {",
  },
  {
    declaresIn: "src/modules/pivot/services/pivotStatus.ts#getStatusForRequest",
    declares: "userId: string | null",
    disposition:
      "guest-safe-no-user-scope:src/modules/pivot/services/pivotStatus.ts#getStatusForRequest",
    evidence: "userId: userId ?? null,",
  },
  {
    declaresIn: "src/modules/study/services/StudyQueueService.ts#isPivotReached",
    declares: "userId: string | null",
    disposition:
      "guest-safe-no-user-scope:src/modules/pivot/services/pivotStatus.ts#isPivotReached",
    evidence: "if (!userId) return false;",
  },
];

// ── Documented structural exclusions ───────────────────────────────────────

/**
 * Optional-`userId` occurrences that are NOT call-facing parameters. Each row
 * carries the structural reason it can never carry an identity into a query —
 * deliberately not a filename allow-list: the test asserts the cited line still
 * holds the literal text and that the parameter scan really does not find it,
 * so a moved or re-shaped exclusion fails instead of silently widening.
 */
interface OptionalUserIdExclusion {
  /** `<file>:<line>` of the occurrence. */
  at: string;
  /** Literal (whitespace-normalized) text asserted on `at`. */
  declares: string;
  /** Why this is a record shape rather than a call-facing parameter. */
  reason: string;
}

const OPTIONAL_USER_ID_EXCLUSIONS: OptionalUserIdExclusion[] = [
  {
    at: "src/modules/mnemonics/repositories/MnemonicsRepository.ts:185",
    declares: "userId: string | null",
    reason:
      "field of the inline record shape `toRecord(raw: { … })` — a Prisma row mapping; the brace-depth rule in `topLevelUserIdParams` excludes it because it is not passed by a caller but read off a row",
  },
  {
    at: "src/modules/mnemonics/types/mnemonics.ts:70",
    declares: "userId: string | null",
    reason:
      "`MnemonicStoryRecord` interface property — the row shape a repository returns; it sits outside every parameter list, so no call site can supply or drop it",
  },
  {
    at: "src/modules/tone-gate/types/index.ts:45",
    declares: "userId: string | null",
    reason:
      "`GateAttemptInput.userId` interface property — the orchestrator input record built by the tone-gate controller (`user:<id>` for a registered caller, `null` for a guest); it sits outside every parameter list, so no call site can supply or drop it",
  },
  {
    at: "src/modules/ai/gateway/ai-gateway.types.ts:21",
    declares: "userId?: string | null",
    reason:
      "`AICallContext.userId` interface property (Epic 34 / Story 34-4) — call-attribution context passed to `IAIGateway.generate`; it is not a guest-reachable route parameter and never gates a read",
  },
  {
    at: "src/modules/ai/types/ai-call-log.ts:39",
    declares: "userId?: string | null",
    reason:
      "`AICallLogEntry.userId` interface property (Epic 34 / Story 34-3) — write-path ledger entry shape, not a call-facing parameter",
  },
  {
    at: "src/modules/ai/types/ai-usage.ts:13",
    declares: "userId?: string | null",
    reason:
      "`AIUsageContext.userId` interface property (Epic 34 / Story 34-7) — TTS quota/ledger attribution context passed to `AudioSynthesizer.synthesizeToPath`; not a guest-reachable read parameter and never gates a Prisma query",
  },
  {
    at: "src/modules/audio/services/AudioSynthesizer.ts:70",
    declares: "userId: string | null",
    reason:
      "`TtsOwner.userId` interface property (Epic 34 / Story 34-7) — internal ledger-attribution record built by `consumeTtsQuota` (resolved owner), not a call-facing parameter and never read into a Prisma query",
  },
  {
    at: "src/modules/release-flags/types/release-flags.ts:53",
    declares: "userId: string | null",
    reason:
      "`ReleaseFlagActor.userId` interface property (Epic 48 / Story 48-4) — the evaluation input record built by `ReleaseFlagGuard` from the verified `req.user`; `null` is a guest. `ReleaseFlagEvaluator.isEnabled` returns OFF for a null actor on an off-policy key before any read; on a follow key (`bridge_enabled`, `month4_pivot_enabled`, decision 2026-12-23) it reads the row and applies `decideGuest`, which is ON only for an enabled row with an empty cohort. The optional identity never selects a row, so it cannot widen a query",
  },
  {
    at: "src/modules/ai/types/ai-call-log.ts:63",
    declares: "userId: string | null",
    reason:
      "`AICallLogRecord.userId` interface property (Epic 34 / Story 34-3) — parsed ledger row shape returned by the write path, not a parameter",
  },
];

// ── Static scanner ─────────────────────────────────────────────────────────

/** `@Controller("prefix")` / `@Controller()` — supplies the route prefix. */
const CONTROLLER_AT = /@Controller\s*\(\s*(?:(["'])([^"']*)\1\s*)?\)/g;
/** A route decorator matched against ONE decorator's text (the path is group 3). */
const ROUTE_DECORATOR = /^@(Get|Post|Put|Patch|Delete)\s*\(\s*(?:(["'])([^"']*)\2\s*)?\)$/;
/** A method declaration at an exact offset (sticky): decorators → modifiers → name `(`. */
const METHOD_AT =
  /(?:(?:public|private|protected|static|readonly|override|abstract|async)\s+)*([A-Za-z_$][\w$]*)\s*(?:<[^<>]*>)?\s*\(/y;

/**
 * Function-like declarations whose first `( … )` is a call-facing parameter
 * list. All three forms this backend uses are scanned, so an optional `userId`
 * cannot hide in the one form the scan forgot:
 *   1. method declarations (classes, object literals, interface members — the
 *      contract of a repository/service/strategy is where its shape is named)
 *   2. `function foo( … )` declarations
 *   3. arrow functions bound to a name: `const foo = async ( … ) => …`
 */
const SIGNATURE_PATTERNS: RegExp[] = [
  /^\s*(?:(?:public|private|protected|static|readonly|override|abstract)\s+)*(?:async\s+)?([A-Za-z_$][\w$]*)\s*(?:<[^<>]*>)?\s*\(/gm,
  /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/gm,
  /^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=(]+)?=\s*(?:async\s*)?\(/gm,
];
/**
 * The three optional-identity shapes: `userId: string | undefined`,
 * `userId: string | null`, and the optional parameter `userId?: string` —
 * including the `_userId` spelling TypeScript's "declared but unused" lint
 * convention produces (`ImeSimulatorStrategy.ts:24`), which is the SAME shape
 * and must be inventoried: "unused today" is one edit away from "used".
 * A required `userId: string` is NOT a P0-1 candidate (Prisma always receives
 * a value), so it is deliberately not matched.
 */
const OPTIONAL_USER_ID =
  /_?userId\??\s*:\s*string\s*\|\s*(?:undefined|null)|_?userId\?\s*:\s*string/g;
/**
 * The same shapes for the occurrence sweep — its own instance so the sweep can
 * never inherit the `lastIndex` left behind by `topLevelUserIdParams`.
 */
const OPTIONAL_USER_ID_SWEEP = new RegExp(OPTIONAL_USER_ID.source, "g");

interface DiscoveredRoute {
  verb: string;
  path: string;
  handler: string;
  usesOptionalAuth: boolean;
}

/** A text-sweep hit: a line-level location and the literal it carries (no method key). */
type OccurrenceSite = { at: string; declares: string };

interface DiscoveredSignature {
  /** `<file>:<line>` — the line-level location, used by the occurrence sweep accounting. */
  at: string;
  /** Backend-relative file of the declaring function. */
  file: string;
  /** Name of the function that declares the optional identity (the inventory key). */
  method: string;
  declares: string;
}

/**
 * Recursively list `.ts` files under `dir`, skipping `__tests__` folders and
 * test files — the inventory is about production source.
 */
function listSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "__tests__") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...listSourceFiles(full));
    else if (entry.name.endsWith(".ts") && !/\.(test|spec)\.ts$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

/** Backend-relative, forward-slash form (`src/modules/...`). */
function relativeToBackend(file: string): string {
  return path.relative(BACKEND_ROOT, file).split(path.sep).join("/");
}

/** Read a `src/modules/<file>.ts:<line>` citation back out of the source. */
function citedSourceLine(reference: string): string {
  const match = /^(src\/modules\/.+\.ts):(\d+)$/.exec(reference);
  if (!match) {
    throw new Error(`"${reference}" is not a "src/modules/<file>.ts:<line>" citation`);
  }
  const lines = fs.readFileSync(path.join(BACKEND_ROOT, match[1]), "utf-8").split(/\r?\n/);
  return lines[Number(match[2]) - 1] ?? "";
}

/** Split a `<file>#<method>` reference into its file and method parts. */
function splitMethodRef(reference: string): [string, string] {
  const hash = reference.lastIndexOf("#");
  if (hash < 0) {
    throw new Error(`"${reference}" is not a "<file>#<method>" reference`);
  }
  return [reference.slice(0, hash), reference.slice(hash + 1)];
}

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, " ");
}

/** Statement keywords that the declaration patterns can match (`if (`), but which declare no function. */
const NON_FUNCTION_KEYWORDS = new Set([
  "if",
  "for",
  "while",
  "switch",
  "catch",
  "return",
  "typeof",
  "await",
  "new",
]);

/**
 * The source text a named method owns, for the citation checks: from the declaration
 * before it up to the next declaration, so a decorator run written above the method
 * (`@UseGuards(...)`) sits inside the segment. Method-name based: it never pins a line.
 * A literal found in the previous method's tail can only widen the segment, which the
 * `evidence` check tolerates; it never narrows it.
 */
function methodSegment(file: string, method: string): string {
  const source = fs.readFileSync(path.join(BACKEND_ROOT, file), "utf-8");
  const found: Array<{ index: number; name: string }> = [];
  for (const pattern of SIGNATURE_PATTERNS) {
    for (const match of source.matchAll(pattern)) {
      if (match.index === undefined || NON_FUNCTION_KEYWORDS.has(match[1])) continue;
      found.push({ index: match.index, name: match[1] });
    }
  }
  found.sort((a, b) => a.index - b.index);
  const boundaries = found.filter(
    (entry, position) => position === 0 || entry.index !== found[position - 1].index,
  );

  const position = boundaries.findIndex((entry) => entry.name === method);
  if (position < 0) {
    throw new Error(`"${method}" is not a declared method in ${file}`);
  }
  const start = position > 0 ? boundaries[position - 1].index : 0;
  const end = position + 1 < boundaries.length ? boundaries[position + 1].index : source.length;
  return source.slice(start, end);
}

/**
 * Skip whitespace and comments from `start`, returning the next code offset.
 * Comments are skipped (never stripped) so every reported line still matches
 * the line number of the real source file.
 */
function skipTrivia(source: string, start: number): number {
  let index = start;
  while (index < source.length) {
    const char = source[index];
    if (/\s/.test(char)) {
      index += 1;
      continue;
    }
    if (char === "/" && source[index + 1] === "/") {
      while (index < source.length && source[index] !== "\n") index += 1;
      continue;
    }
    if (char === "/" && source[index + 1] === "*") {
      index += 2;
      while (index < source.length && !(source[index] === "*" && source[index + 1] === "/")) {
        index += 1;
      }
      index += 2;
      continue;
    }
    break;
  }
  return index;
}

/**
 * Match one decorator at `start` (which must sit on `@`): the identifier plus,
 * when one follows, its argument list scanned to the matching `)` so arbitrary
 * nesting (e.g. `@UseInterceptors(FileInterceptor("a", { storage: x }))`) is
 * captured whole. Returns null when `start` does not point at a decorator.
 */
function matchDecoratorAt(source: string, start: number): { text: string; end: number } | null {
  if (source[start] !== "@") return null;
  const identifier = /[A-Za-z_$][\w$]*/y;
  identifier.lastIndex = start + 1;
  const ident = identifier.exec(source);
  if (!ident) return null;
  const identEnd = identifier.lastIndex;
  const argsStart = skipTrivia(source, identEnd);
  if (source[argsStart] !== "(") return { text: source.slice(start, identEnd), end: identEnd };
  let depth = 0;
  for (let index = argsStart; index < source.length; index += 1) {
    if (source[index] === "(") depth += 1;
    else if (source[index] === ")") {
      depth -= 1;
      if (depth === 0) {
        return { text: source.slice(start, index + 1), end: index + 1 };
      }
    }
  }
  return { text: source.slice(start), end: source.length };
}

/**
 * Every route handler in a controller SOURCE, with the decorators that precede
 * it. Placement is irrelevant: the walk collects any contiguous run of
 * decorators (same line or stacked, single-line or wrapped arguments) and binds
 * it to the next method declaration, so `@Get("x") @UseGuards(OptionalAuthGuard)`
 * and the multi-line form classify identically.
 */
function scanControllerSource(source: string, handlerFile: string): DiscoveredRoute[] {
  const prefixes = [...source.matchAll(CONTROLLER_AT)].map((match) => ({
    index: match.index ?? 0,
    prefix: match[2] ?? "",
  }));

  const routes: DiscoveredRoute[] = [];
  let decorators: string[] = [];
  let cursor = 0;

  while (cursor < source.length) {
    cursor = skipTrivia(source, cursor);

    const decorator = matchDecoratorAt(source, cursor);
    if (decorator) {
      decorators.push(decorator.text);
      cursor = decorator.end;
      continue;
    }

    METHOD_AT.lastIndex = cursor;
    const method = METHOD_AT.exec(source);
    if (method) {
      const route = decorators
        .map((text) => ROUTE_DECORATOR.exec(text))
        .find((match): match is RegExpExecArray => match !== null);
      if (route) {
        const routePath = route[3] ?? "";
        const prefix = prefixes.filter((entry) => entry.index < cursor).at(-1)?.prefix ?? "";
        routes.push({
          verb: route[1].toUpperCase(),
          path: `/${[prefix, routePath].filter((part) => part.length > 0).join("/")}`,
          handler: `${handlerFile}#${method[1]}`,
          usesOptionalAuth: decorators.some((text) => text.includes("OptionalAuthGuard")),
        });
      }
      decorators = [];
      cursor = METHOD_AT.lastIndex;
      continue;
    }

    // Any other token ends the decorator run: a decorator only ever binds to
    // the method declaration that follows it with nothing but trivia between.
    decorators = [];
    cursor += 1;
  }

  return routes;
}

/** {@link scanControllerSource} against a file on disk. */
function scanController(file: string): DiscoveredRoute[] {
  return scanControllerSource(fs.readFileSync(file, "utf-8"), relativeToBackend(file));
}

/** Slice the balanced `( … )` parameter list that opens at `openIndex`. */
function extractParams(text: string, openIndex: number): { params: string; offset: number } {
  let depth = 0;
  for (let cursor = openIndex; cursor < text.length; cursor += 1) {
    if (text[cursor] === "(") depth += 1;
    if (text[cursor] === ")") {
      depth -= 1;
      if (depth === 0) {
        return { params: text.slice(openIndex + 1, cursor), offset: openIndex + 1 };
      }
    }
  }
  return { params: "", offset: openIndex + 1 };
}

/**
 * Optional-`userId` parameters declared at the TOP level of a parameter list.
 * Nested object-type members (e.g. `toRecord(raw: { userId: string | null })`)
 * are record shapes, not call-facing parameters, so the brace depth excludes
 * them.
 */
function topLevelUserIdParams(params: string): Array<{ index: number; declares: string }> {
  const found: Array<{ index: number; declares: string }> = [];
  let depth = 0;

  for (let index = 0; index < params.length; index += 1) {
    const char = params[index];
    if (char === "{" || char === "[" || char === "(") {
      depth += 1;
      continue;
    }
    if (char === "}" || char === "]" || char === ")") {
      depth -= 1;
      continue;
    }
    if (depth !== 0 || /[\w$]/.test(params[index - 1] ?? "")) continue;

    OPTIONAL_USER_ID.lastIndex = index;
    const match = OPTIONAL_USER_ID.exec(params);
    if (match && match.index === index) {
      found.push({ index, declares: match[0].replace(/\s+/g, " ") });
    }
  }

  return found;
}

/**
 * Every optional-`userId` parameter in a module SOURCE, whatever function form
 * declares it (method, `function`, or arrow) — see {@link SIGNATURE_PATTERNS}.
 * The same parameter can match more than one pattern, so results are deduped
 * by offset.
 */
function scanOptionalUserIdParamsSource(
  source: string,
  handlerFile: string,
): DiscoveredSignature[] {
  const signatures: DiscoveredSignature[] = [];
  const seen = new Set<number>();

  for (const pattern of SIGNATURE_PATTERNS) {
    for (const match of source.matchAll(pattern)) {
      if (match.index === undefined) continue;
      const openIndex = match.index + match[0].length - 1;
      const { params, offset } = extractParams(source, openIndex);

      for (const param of topLevelUserIdParams(params)) {
        const absoluteIndex = offset + param.index;
        if (seen.has(absoluteIndex)) continue;
        seen.add(absoluteIndex);
        const line = source.slice(0, absoluteIndex).split("\n").length;
        signatures.push({
          at: `${handlerFile}:${line}`,
          file: handlerFile,
          method: match[1],
          declares: param.declares,
        });
      }
    }
  }

  return signatures;
}

/** {@link scanOptionalUserIdParamsSource} against a file on disk. */
function scanOptionalUserIdParams(file: string): DiscoveredSignature[] {
  return scanOptionalUserIdParamsSource(fs.readFileSync(file, "utf-8"), relativeToBackend(file));
}

/**
 * EVERY optional-`userId` occurrence in a file, found by a plain text sweep —
 * no knowledge of function forms at all. This is the backstop the pattern scan
 * cannot be: if a new shape appears that `SIGNATURE_PATTERNS` does not
 * recognise (a function-typed property, an exotic declaration), the sweep still
 * sees it and the inventory fails instead of going quietly blind.
 *
 * Comment lines are skipped (`// …`, `/* …` and the ` * …` lines of a JSDoc
 * block): prose that DESCRIBES a shape (`review/types/review.ts:34`) declares
 * nothing.
 */
function scanOptionalUserIdOccurrencesSource(
  source: string,
  handlerFile: string,
): OccurrenceSite[] {
  const lines = source.split(/\r?\n/);
  const occurrences: OccurrenceSite[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    if (/^\s*(?:\/\/|\/\*|\*)/.test(lines[index])) continue;
    for (const match of lines[index].matchAll(OPTIONAL_USER_ID_SWEEP)) {
      occurrences.push({
        at: `${handlerFile}:${index + 1}`,
        declares: match[0].replace(/\s+/g, " "),
      });
    }
  }

  return occurrences;
}

/** {@link scanOptionalUserIdOccurrencesSource} against a file on disk. */
function scanOptionalUserIdOccurrences(file: string): OccurrenceSite[] {
  return scanOptionalUserIdOccurrencesSource(
    fs.readFileSync(file, "utf-8"),
    relativeToBackend(file),
  );
}

// ── Discovery (top-level: these are pure filesystem reads) ─────────────────

/**
 * Every non-test module source file — the signature scan's root. Every layer is
 * in scope (`repositories/`, `services/`, `strategies/`, `types/`, …): an
 * optional `userId` in a directory the scan skipped is exactly the porosity
 * this inventory exists to prevent.
 */
const MODULE_SOURCE_FILES = listSourceFiles(MODULES_ROOT);

/**
 * Controllers are discovered by FILENAME, not by path: any `*.controller.ts`
 * under `src/modules/**` or `src/nest/**`. `nest/` is where they live today, but
 * a controller added anywhere else (the retired Express `api/` shape, or the
 * shell) must not be able to go invisible.
 */
const CONTROLLER_FILES = [...listSourceFiles(MODULES_ROOT), ...listSourceFiles(NEST_ROOT)].filter(
  (file) => path.basename(file).endsWith(".controller.ts"),
);

const DISCOVERED_ROUTES = CONTROLLER_FILES.flatMap(scanController);

const DISCOVERED_SIGNATURES = MODULE_SOURCE_FILES.flatMap(scanOptionalUserIdParams);

const DISCOVERED_OCCURRENCES = MODULE_SOURCE_FILES.flatMap(scanOptionalUserIdOccurrences);

/** Fails with the guidance message when the two sets differ (either way). */
function expectSameSet(discovered: string[], declared: string[], guidance: string): void {
  const unlisted = discovered.filter((entry) => !declared.includes(entry));
  const stale = declared.filter((entry) => !discovered.includes(entry));
  expect(
    { unlisted, stale },
    [
      guidance,
      unlisted.length > 0 ? `UNLISTED in this file: ${unlisted.join(" | ")}.` : "",
      stale.length > 0
        ? `LISTED but no longer in the source (delete or update the row): ${stale.join(" | ")}.`
        : "",
    ]
      .filter(Boolean)
      .join(" "),
  ).toEqual({ unlisted: [], stale: [] });
}

// ── Inventory ──────────────────────────────────────────────────────────────

describe("OptionalAuthGuard coverage inventory (Story 25-1)", () => {
  it("lists one reviewed row per @UseGuards(OptionalAuthGuard) handler", () => {
    const discovered = DISCOVERED_ROUTES.filter((route) => route.usesOptionalAuth).map(
      (route) => `${route.verb} ${route.path} ${route.handler}`,
    );
    const declared = OPTIONAL_AUTH_ROUTES.map((row) => `${row.verb} ${row.path} ${row.handler}`);

    expectSameSet(
      discovered,
      declared,
      "A new OptionalAuthGuard route must be added to the OPTIONAL_AUTH_ROUTES table in this file, " +
        "with its guest behaviour (`req.userId === undefined`) and the repositories/services it reaches — " +
        "a guest-reachable read must never land unlisted (P0-1, Story 25-1).",
    );
  });

  it("lists one reviewed row per optional-userId declaration in module source", () => {
    const discovered = DISCOVERED_SIGNATURES.map(
      (signature) => `${signature.file}#${signature.method} ${signature.declares}`,
    );
    const declared = OPTIONAL_USER_ID_SIGNATURES.map((row) => `${row.declaresIn} ${row.declares}`);

    expectSameSet(
      discovered,
      declared,
      "A new optional-userId signature must be added to the OPTIONAL_USER_ID_SIGNATURES table in this file " +
        "with a disposition (`structural-reject`, `guarded-unreachable:<file:line>` or " +
        "`guest-safe-no-user-scope:<file:line>`) and the source line that proves it. " +
        "Prisma drops `undefined` where-keys, so an unclassified optional userId is a P0-1 candidate.",
    );
  });

  it("accounts for every optional-userId occurrence in module source (no blind spot)", () => {
    const accounted = new Set([
      ...DISCOVERED_SIGNATURES.map((signature) => `${signature.at} ${signature.declares}`),
      ...OPTIONAL_USER_ID_EXCLUSIONS.map((row) => `${row.at} ${row.declares}`),
    ]);
    const unaccounted = DISCOVERED_OCCURRENCES.map(
      (occurrence) => `${occurrence.at} ${occurrence.declares}`,
    ).filter((entry) => !accounted.has(entry));

    expect(
      DISCOVERED_OCCURRENCES.length,
      "The sweep found fewer shapes than the parameter scan — the sweep regex is broken and this " +
        "test would otherwise pass vacuously.",
    ).toBeGreaterThanOrEqual(DISCOVERED_SIGNATURES.length);

    expect(
      unaccounted,
      "The text sweep found an optional userId that neither the parameter scan nor " +
        "OPTIONAL_USER_ID_EXCLUSIONS accounts for. It is most likely a function form " +
        "`SIGNATURE_PATTERNS` does not know (add it there, then add the row) or a non-parameter " +
        "shape (document it in OPTIONAL_USER_ID_EXCLUSIONS with its structural reason). The sweep " +
        "exists so a shape the scan cannot parse fails here instead of slipping through unclassified.",
    ).toEqual([]);
  });

  it("documents a structural reason for every excluded occurrence", () => {
    const discovered = DISCOVERED_SIGNATURES.map(
      (signature) => `${signature.at} ${signature.declares}`,
    );

    for (const row of OPTIONAL_USER_ID_EXCLUSIONS) {
      expect(
        citedSourceLine(row.at).replace(/\s+/g, " "),
        `Exclusion ${row.at} no longer holds "${row.declares}" — re-check whether it is still a record shape.`,
      ).toContain(row.declares);
      expect(row.reason.length, `Exclusion ${row.at} has no structural reason`).toBeGreaterThan(20);
      expect(
        DISCOVERED_OCCURRENCES.map((occurrence) => `${occurrence.at} ${occurrence.declares}`),
        `Exclusion ${row.at} is not reported by the sweep — either the occurrence moved or the sweep ` +
          "no longer sees it, so this row is proving nothing.",
      ).toContain(`${row.at} ${row.declares}`);
      expect(
        discovered,
        `${row.at} is excluded as a non-parameter, but the parameter scan DID discover it — ` +
          "delete the exclusion row and classify it in OPTIONAL_USER_ID_SIGNATURES instead.",
      ).not.toContain(`${row.at} ${row.declares}`);
    }
  });

  // ── Scanner self-tests ───────────────────────────────────────────────────
  // The inventory is only as good as these two scanners. Each is exercised on
  // a fixture STRING through the same function the real files go through, so a
  // decorator-placement or declaration-form regression fails here with a
  // readable message instead of showing up as a mysterious inventory diff.

  it("scanner: binds decorators by proximity, not by line", () => {
    const fixture = [
      'import { Controller, Get, Post, Put, Req } from "@nestjs/common";',
      "",
      '@Controller("v1/fixture")',
      "export class FixtureController {",
      '  @Get("same-line") @UseGuards(OptionalAuthGuard) async getSameLine(@Req() req: Request) {}',
      "",
      '  @Get("stacked")',
      "  @UseGuards(RequireAuthGuard)",
      "  @HttpCode(200)",
      "  async getStacked(@Req() req: Request) {}",
      "",
      '  @Post("wrapped-guard")',
      "  @UseGuards(",
      "    RequireAuthGuard,",
      "    OptionalAuthGuard,",
      "  )",
      "  async postWrapped(@Body() body: unknown) {}",
      "",
      '  // @Get("commented-out")',
      '  @Put("multi-line-signature")',
      "  @UseGuards(OptionalAuthGuard)",
      "  async putMultiLine(",
      '    @Param("id") id: string,',
      "    @Req() req: Request,",
      "  ): Promise<unknown> {",
      "    return undefined;",
      "  }",
      "}",
    ].join("\n");

    const routes = scanControllerSource(fixture, "src/modules/fixture/nest/fixture.controller.ts");

    expect(routes.map((route) => `${route.verb} ${route.path}`)).toEqual([
      "GET /v1/fixture/same-line",
      "GET /v1/fixture/stacked",
      "POST /v1/fixture/wrapped-guard",
      "PUT /v1/fixture/multi-line-signature",
    ]);
    expect(routes.map((route) => route.usesOptionalAuth)).toEqual([true, false, true, true]);
    expect(routes.map((route) => route.handler.split("#")[1])).toEqual([
      "getSameLine",
      "getStacked",
      "postWrapped",
      "putMultiLine",
    ]);
  });

  it("scanner: finds optional userId in every function form and ignores record shapes", () => {
    const fixture = [
      "export class FixtureRepository {",
      "  async findOne(userId?: string): Promise<unknown> {",
      "    return this.toRecord({ userId: null });",
      "  }",
      "",
      "  private toRecord(raw: { userId: string | null; other: string }): unknown {",
      "    return raw;",
      "  }",
      "}",
      "",
      "export async function findTwo(userId: string | null, other: string) {",
      "  return other;",
      "}",
      "",
      "export const findThree = async (",
      "  other: string,",
      "  userId?: string,",
      ") => other;",
      "",
      "// async findCommented(userId?: string) {}",
    ].join("\n");

    const signatures = scanOptionalUserIdParamsSource(
      fixture,
      "src/modules/fixture/repositories/FixtureRepository.ts",
    );

    const FIXTURE_FILE = "src/modules/fixture/repositories/FixtureRepository.ts";
    expect(signatures).toEqual([
      {
        at: `${FIXTURE_FILE}:2`,
        file: FIXTURE_FILE,
        method: "findOne",
        declares: "userId?: string",
      },
      {
        at: `${FIXTURE_FILE}:11`,
        file: FIXTURE_FILE,
        method: "findTwo",
        declares: "userId: string | null",
      },
      {
        at: `${FIXTURE_FILE}:17`,
        file: FIXTURE_FILE,
        method: "findThree",
        declares: "userId?: string",
      },
    ]);
  });

  it("sweep: catches a shape the parameter scan cannot parse", () => {
    // A function-typed PROPERTY: the parameter patterns do not see it (no
    // `name(` declaration on the line), so only the sweep can report it. This
    // is the proof that the "no blind spot" test above is not vacuous.
    const fixture = [
      "export interface FixtureOptions {",
      "  onLoad?: (userId?: string) => void;",
      "}",
    ].join("\n");

    expect(scanOptionalUserIdParamsSource(fixture, "src/modules/fixture/types/fixture.ts")).toEqual(
      [],
    );
    expect(
      scanOptionalUserIdOccurrencesSource(fixture, "src/modules/fixture/types/fixture.ts"),
    ).toEqual([{ at: "src/modules/fixture/types/fixture.ts:2", declares: "userId?: string" }]);
  });

  it("discovers a handler for every route decorator in the controller files", () => {
    // Self-consistency: the number of routes the scanner reports must equal the
    // number of route decorators actually written in the discovered files. A
    // scanner that silently drops a handler (the F2 "porous inventory" class)
    // fails here even when the dropped handler mounts no guard.
    //
    // Counted at LINE START (`@Get(` / `@Post(` …), which is comment-safe: the
    // prose in these controllers mentions routes as `* → \`@Get("items")\``,
    // never at the start of a line.
    const written = CONTROLLER_FILES.reduce(
      (total, file) =>
        total +
        fs
          .readFileSync(file, "utf-8")
          .split(/\r?\n/)
          .filter((line) => /^\s*@(?:Get|Post|Put|Patch|Delete)\s*\(/.test(line)).length,
      0,
    );

    expect(
      DISCOVERED_ROUTES.length,
      `${CONTROLLER_FILES.length} controller file(s) declare ${written} route decorator(s) but the ` +
        `scanner found ${DISCOVERED_ROUTES.length} handler(s) — a decorator placement or a method ` +
        "declaration form is not being parsed.",
    ).toBe(written);
  });

  it("declares each optional userId inside its named method, with the disposition evidence in that method", () => {
    for (const row of OPTIONAL_USER_ID_SIGNATURES) {
      const [file, method] = splitMethodRef(row.declaresIn);
      expect(
        normalizeWhitespace(methodSegment(file, method)),
        `OPTIONAL_USER_ID_SIGNATURES row ${row.declaresIn} no longer declares "${row.declares}" — ` +
          "re-review the disposition before updating the row.",
      ).toContain(row.declares);

      const disposition = /^([a-z-]+):(.+)#(.+)$/.exec(row.disposition);
      const dispositionRef = disposition ? `${disposition[2]}#${disposition[3]}` : "";
      const [dispositionFile, dispositionMethod] = splitMethodRef(dispositionRef);
      expect(
        normalizeWhitespace(methodSegment(dispositionFile, dispositionMethod)),
        `Disposition row ${row.declaresIn} cites ${dispositionRef} as "${row.evidence}", but that method does not ` +
          "contain it — the guard/rejection moved, so re-verify the disposition (do not just change the text).",
      ).toContain(normalizeWhitespace(row.evidence));
    }
  });

  it("documents a guest behaviour and a reached dependency for every route", () => {
    for (const row of OPTIONAL_AUTH_ROUTES) {
      expect(
        row.guestBehaviour.length,
        `${row.verb} ${row.path} has no guestBehaviour`,
      ).toBeGreaterThan(10);
      expect(row.reaches.length, `${row.verb} ${row.path} has no reaches`).toBeGreaterThan(3);
    }
  });

  it("keeps every srsCardState query on an auth-safe path (review requireAuth; study guest short-circuit)", () => {
    const srsFiles = listSourceFiles(MODULES_ROOT)
      .filter((file) => fs.readFileSync(file, "utf-8").includes("prisma.srsCardState"))
      .map(relativeToBackend);

    expect(srsFiles).toEqual([
      "src/modules/bridge/repositories/BridgeRepository.ts",
      "src/modules/pivot/repositories/PivotRepository.ts",
      // Epic 53 / Story 53-2: `GET /v1/progress/summary` is `RequireAuthGuard` (a guest gets 401 before any read).
      "src/modules/progress/repositories/ProgressSummaryRepository.ts",
      "src/modules/readers/repositories/ReadersRepository.ts",
      "src/modules/review/repositories/ReviewRepository.ts",
      "src/modules/study/repositories/StudyQueueRepository.ts",
    ]);

    // The readers SRS read (signed-in mastery evidence for the passage render mode) is
    // reached only after the guest short-circuit in ReadersService.resolveRenderState.
    const readersServiceSource = fs.readFileSync(
      path.join(MODULES_ROOT, "readers", "services", "ReadersService.ts"),
      "utf-8",
    );
    const guestGuard = readersServiceSource.indexOf("if (!userId) {");
    const masteryRead = readersServiceSource.indexOf(
      "this.repository.findAudioSpokenWordEvidence(userId)",
    );
    expect(guestGuard).toBeGreaterThan(-1);
    expect(masteryRead).toBeGreaterThan(guestGuard);

    // The bridge SRS read (Epic 41 / 41-4, `POST /v1/bridge/confirm`) is reached only after the
    // controller's guest short-circuit, so a guest never reaches BridgeConfirmService.
    const bridgeControllerSource = fs.readFileSync(
      path.join(MODULES_ROOT, "bridge", "nest", "bridge-nest.controller.ts"),
      "utf-8",
    );
    const bridgeGuestGuard = bridgeControllerSource.indexOf("if (userId === undefined)");
    const bridgeServiceCall = bridgeControllerSource.indexOf("this.confirmService.confirm(");
    expect(bridgeGuestGuard).toBeGreaterThan(-1);
    expect(bridgeServiceCall).toBeGreaterThan(bridgeGuestGuard);

    // The pivot SRS read (optional-auth progression pivot-status route) is wired through
    // the pivot repository port, which PivotStatusService.getStatus reaches only after its
    // guest short-circuit.
    const pivotStatusSource = fs.readFileSync(
      path.join(MODULES_ROOT, "pivot", "services", "pivotStatus.ts"),
      "utf-8",
    );
    const pivotGuestGuard = pivotStatusSource.indexOf("if (!userId) {");
    const pivotSrsRead = pivotStatusSource.indexOf("findAudioSpokenWordEvidence(userId)");
    expect(pivotGuestGuard).toBeGreaterThan(-1);
    expect(pivotSrsRead).toBeGreaterThan(pivotGuestGuard);

    const reviewRoutes = CONTROLLER_FILES.filter((file) =>
      file.includes(`${path.sep}review${path.sep}`),
    ).flatMap(scanController);

    expect(reviewRoutes.length).toBeGreaterThan(0);
    expect(reviewRoutes.filter((route) => route.usesOptionalAuth)).toEqual([]);

    // Study queue is optional-auth, so its guest branch must short-circuit
    // before the repository: the reviewed inventory row says "no SRS read" and
    // the service's guest check precedes findLearnerProfile.
    const studyRoutes = CONTROLLER_FILES.filter((file) =>
      file.includes(`${path.sep}study${path.sep}`),
    ).flatMap(scanController);
    expect(studyRoutes.filter((route) => route.usesOptionalAuth)).toHaveLength(1);

    const studyRow = OPTIONAL_AUTH_ROUTES.find((row) => row.path === "/v1/study/queue");
    expect(studyRow, "study queue must stay in OPTIONAL_AUTH_ROUTES").toBeDefined();
    expect(studyRow?.guestBehaviour).toContain("no SRS read");

    const studyServiceSource = fs.readFileSync(
      path.join(BACKEND_ROOT, "src", "modules", "study", "services", "StudyQueueService.ts"),
      "utf-8",
    );
    const guestShortCircuit = studyServiceSource.indexOf("identity === null");
    const profileRead = studyServiceSource.indexOf("findLearnerProfile");
    expect(guestShortCircuit).toBeGreaterThan(-1);
    expect(profileRead).toBeGreaterThan(guestShortCircuit);
  });
});
