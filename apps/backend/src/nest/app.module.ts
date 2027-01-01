/**
 * @file apps/backend/src/nest/app.module.ts
 * @description Root NestJS module for the dev-only shell (Story 24-2).
 *
 * Wires every ported feature module plus `SharedModule` (shared infra
 * providers), `GuardsModule` (calibrated auth guards) and the global
 * `AppExceptionFilter` (APP_FILTER) so every 4xx/5xx emits the
 * `{ code, message, requestId }` envelope. The guards are NOT global — modules
 * apply them per-route via `@UseGuards`.
 *
 * MOUNT-ORDER SUBTLETY (parity-critical): `FoundationsModule` is imported
 * BEFORE `CharactersModule` — Nest registers routes in module-import order
 * onto the same Express router (first-match-wins), so foundations'
 * `GET /v1/characters/:glyph` captures every single-segment
 * `/v1/characters/<x>` and shadows the characters module's `:glyph` (plus its
 * `/search` / `/frequency`), byte-for-byte. `HealthModule` is self-contained
 * (SharedModule + the Redis singleton — no cross-module imports since Story
 * 33-3); all other import order is immaterial (no overlapping prefixes).
 */

import { Module } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { WordsModule } from "../modules/words/nest/words.module.js";
import { PhoneticClustersModule } from "../modules/phonetic-clusters/nest/phonetic-clusters.module.js";
import { GrammarModule } from "../modules/grammar/nest/grammar.module.js";
import { ChengyuModule } from "../modules/chengyu/nest/chengyu.module.js";
import { AuthModule } from "../modules/auth/nest/auth.module.js";
import { FoundationsModule } from "../modules/foundations/nest/foundations.module.js";
import { RadicalsModule } from "../modules/radicals/nest/radicals.module.js";
import { CharactersModule } from "../modules/characters/nest/characters.module.js";
import { MnemonicsModule } from "../modules/mnemonics/nest/mnemonics.module.js";
import { AssistantModule } from "../modules/assistant/nest/assistant.module.js";
import { AudioModule } from "../modules/audio/nest/audio.module.js";
import { HealthModule } from "../modules/health/nest/health.module.js";
import { ObservabilityModule } from "../modules/observability/observability.module.js";
import { ReviewModule } from "../modules/review/nest/review.module.js";
import { ReadersModule } from "../modules/readers/nest/readers.module.js";
import { QuizModule } from "../modules/quiz/nest/quiz.module.js";
import { ProgressionModule } from "../modules/progression/nest/progression.module.js";
import { ToneGateModule } from "../modules/tone-gate/nest/tone-gate.module.js";
import { SpeechScoringModule } from "../modules/speech-scoring/nest/speech-scoring.module.js";
import { GoalRouterModule } from "../modules/goal-router/nest/goal-router.module.js";
import { ExamPrepModule } from "../modules/exam-prep/nest/exam-prep.module.js";
import { ProgressModule } from "../modules/progress/nest/progress.module.js";
import { BridgeModule } from "../modules/bridge/nest/bridge.module.js";
import { SpeakingGuardrailModule } from "../modules/speaking-guardrail/nest/speaking-guardrail.module.js";
import { StudyModule } from "../modules/study/nest/study.module.js";
import { ActivityModule } from "../modules/activity/nest/activity.module.js";
import { AiModule } from "../modules/ai/nest/ai.module.js";
import { TelemetryModule } from "../modules/telemetry/nest/telemetry.module.js";
import { ReleaseFlagsModule } from "../modules/release-flags/nest/release-flags.module.js";
import { CurriculumHskAdminModule } from "../modules/curriculum-hsk-admin/nest/curriculum-hsk-admin.module.js";
import { CarryoverWeightModule } from "../modules/carryover-weight/nest/carryover-weight.module.js";
import { PreferencesModule } from "../modules/preferences/nest/preferences.module.js";
import { HskGoalModule } from "../modules/hsk-goal/nest/hsk-goal.module.js";
import { QuickTestModule } from "../modules/quick-test/nest/quick-test.module.js";
import { SessionRunModule } from "../modules/session-run/nest/session-run.module.js";
import { SharedModule } from "./shared/shared.module.js";
import { GuardsModule } from "./guards/guards.module.js";
import { AppExceptionFilter } from "./exception.filter.js";

@Module({
  imports: [
    WordsModule,
    PhoneticClustersModule,
    GrammarModule,
    ChengyuModule,
    AuthModule,
    // Foundations BEFORE Characters — reproduces the mount-order shadow where
    // foundations' `GET /v1/characters/:glyph` captures the single-segment
    // character path (see the class docstring on FoundationsNestController).
    FoundationsModule,
    RadicalsModule,
    CharactersModule,
    // AI (Epic 34): the single AI seam — server-side flag store,
    // AICallLog write path, IAIGateway and IAIQuota. Consumed by
    // MnemonicsModule, QuizModule, ReadersModule and AudioModule via their own
    // AiModule import; root order is immaterial. One controller
    // (`GET /v1/ai/cost`); `/v1/ai` overlaps no other module prefix — no
    // mount-order interaction.
    AiModule,
    MnemonicsModule,
    // Audio (POST /v1/tts, calibrated OptionalAuthGuard) + Health (GET
    // /v1/live, /v1/ready and the legacy /v1/health alias; self-contained
    // since Story 33-3). No prefix overlap with the above.
    AudioModule,
    HealthModule,
    // Observability (Epic 33 / Story 33-4): `GET /v1/metrics` bearer-guarded
    // JSON snapshot (`METRICS_TOKEN`; unset -> 404). Self-contained — no
    // cross-module imports. Later hosts alerting (33-5) and client-error
    // capture (33-8). Path /v1/metrics shares no prefix with any other module.
    ObservabilityModule,
    // Review (GET /v1/review/items + /due-count, POST /v1/review/result) with
    // the calibrated RequireAuthGuard (24-11) — user-scoped SRS state; the
    // repository reads/writes the absorbed additive SrsCardState table. Route
    // path /v1/review/* shares no prefix with any other module.
    ReviewModule,
    // Readers (11 routes — the largest port, 24-12): passages list/get + the
    // passage-audio POST (calibrated OptionalAuthGuard, F5 cache-first-free for
    // guests), generate (RequireAuthGuard + the shared daily AI quota
    // `IAIQuota.consume` + the 5-passage storage cap) + sessions/bookmarks
    // (RequireAuthGuard). Imports AudioModule for the AudioService +
    // AUDIO_PASSAGE_PATHS DI (no direct modules/audio import in Nest land). Path
    // /v1/readers/* shares no prefix with any other module.
    ReadersModule,
    // Quiz (8 routes, 24-13): config/questions/attempts(×4)/feedback + the
    // sandhi-drill route (sandhi-drill lives on its own controller). The guest
    // quiz SUBMIT surface gets the calibrated OptionalAuthGuard (session-local
    // mock shapes, no persistence); attempts GET + feedback → RequireAuthGuard.
    // Imports ProgressionModule via forwardRef (circular-DI ADR). Path
    // /v1/quiz/* shares no prefix with any other module.
    QuizModule,
    // Progression (7 routes, 24-13): foundation-progress/phase-gate/gates/
    // radical-progress. Read routes → calibrated OptionalAuthGuard (guest →
    // session-local/empty; the `/gates` guest branch is CALIBRATED to
    // Phase-1-only — not the all-passed GUEST shape Express still returns);
    // write routes → RequireAuthGuard. Imports QuizModule via forwardRef
    // (circular-DI ADR). Path /v1/progression/* shares no prefix with any other
    // module.
    ProgressionModule,
    // Tone gate (Epic 29): `GET /v1/tone-gate/drills` (public 20-item
    // minimal-pair reference dataset) + `GET /v1/tone-gate/status`
    // (OptionalAuthGuard — registered callers read PhaseGate.toneGatePassed,
    // guests verify the signed HttpOnly toneGateToken cookie; returns
    // `{ passed: boolean }` with no scores). Path /v1/tone-gate/* shares no
    // prefix with any other module.
    ToneGateModule,
    // Speech scoring (Epic 31 / Story 31-2): `POST /v1/speaking/attempts`
    // (OptionalAuthGuard, multipart) scores one A1 shadowing / A2 read-aloud
    // take through the `TONE_SCORER` seam, under the 1500 ms latency budget
    // (504 SPEECH_API_LATENCY_EXCEEDED) with ephemeral audio wiped after the
    // score (F-02). The M1 production binding is `NotConfiguredToneScorer`
    // (503 SCORER_UNAVAILABLE, never a pass); vendor wiring lands in M2 (31-1).
    // Path /v1/speaking/attempts shares no prefix with any other module.
    SpeechScoringModule,
    // Goal router (Epic 30 / Story 30-3): `POST /v1/goal-router/decisions`
    // (RequireAuthGuard) validates + recomputes the shared decision matrix and
    // writes track + goal fields through `LearnerTrackService.setTrack` with
    // source `goal_router`. Path /v1/goal-router/* shares no prefix with any
    // other module.
    GoalRouterModule,
    // Exam prep (Epic 46 / Story 46-4): `POST /v1/exam-prep/mocks/start` and `/submit`
    // (public; stateless, nothing persisted). Path /v1/exam-prep/* shares no prefix.
    ExamPrepModule,
    // Progress summary (Epic 53 / Story 53-2): `GET /v1/progress/summary` (RequireAuthGuard).
    ProgressModule,
    // Path-switch bridge (Epic 41 / Story 41-4): `POST /v1/bridge/confirm` (OptionalAuthGuard;
    // guests get no write). Path /v1/bridge/* shares no prefix with any other module.
    BridgeModule,
    // Speaking guardrail (Epic 37 / Story 37-2): `GET /v1/speaking/status`,
    // `POST /v1/speaking/log`, `PUT /v1/speaking/target` (RequireAuthGuard; no
    // tier or route gate). Siblings of /v1/speaking/attempts on distinct paths.
    SpeakingGuardrailModule,
    // Study (Epic 35 / Story 35-5): `GET /v1/study/queue?limit=` with the
    // calibrated `OptionalAuthGuard` (no tone-gate lock, Epic 52 / Story 52-1);
    // returns the banded `StudyQueueResponse`. Path /v1/study/* shares no prefix
    // with any other module.
    StudyModule,
    // Activity (Epic 32 / Story 32-3): the single ActivityEvent write path
    // (`ActivityService.record`, non-blocking, strict Zod + recursive no-PII).
    // No controllers and no route prefix — no mount-order interaction.
    ActivityModule,
    // Assistant (Epic 42 / Story 42-6): `POST /v1/assistant/explain` (OptionalAuthGuard; guests
    // read cache and shared rows and generate under the demo quota) and
    // `POST /v1/assistant/feedback` (RequireAuthGuard; guests get 401). Path /v1/assistant/*
    // shares no prefix with any other module.
    AssistantModule,
    // Telemetry (Epic 47 / Story 47-9): `GET /v1/admin/telemetry/kpis` (AuthGuard + AdminGuard).
    // Path /v1/admin/* shares no prefix with any other module.
    TelemetryModule,
    // Release flags (Epic 48 / Story 48-4, audit 48-2): `PUT /v1/admin/flags/:flagKey` (AuthGuard +
    // AdminGuard; appends an AuditLog row in the same transaction). No learner route is gated yet.
    ReleaseFlagsModule,
    // Curriculum HSK edit (Epic 48 / Story 48-2): `PUT /v1/admin/curriculum/{words,characters}/:id/hsk-level`
    // (AuthGuard + AdminGuard; appends an AuditLog row in the same transaction).
    CurriculumHskAdminModule,
    // Carryover weight (Epic 48 / Story 48-2): `GET` and `PUT /v1/admin/carryover/weight` (AuthGuard +
    // AdminGuard; PUT appends an AuditLog row in the same transaction).
    CarryoverWeightModule,
    // Preferences (Epic 49 / Story 49-2): `GET` and `PUT /v1/preferences/script` (RequireAuthGuard).
    // Path /v1/preferences/* shares no prefix with any other module.
    PreferencesModule,
    // HSK goal (Epic 55 / Story 55-2): `GET` and `PUT /v1/hsk/goal` (RequireAuthGuard). Path /v1/hsk/* shares no prefix.
    HskGoalModule,
    QuickTestModule,
    // Saved daily run (Epic 51 / Story 51-9): `GET`, `PUT` and `DELETE /v1/session/run` (RequireAuthGuard).
    SessionRunModule,
    SharedModule,
    GuardsModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: AppExceptionFilter }],
})
export class AppModule {}
