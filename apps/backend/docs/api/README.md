---
purpose: "Backend API reference — 7 domains (auth, health, caching, TTS, AI feedback, errors, env)"
status: active
last-verified: 2026-12-18
type: guide
---

# Backend API Specification

**Last Updated:** December 18, 2026

API reference for the NestJS backend server, covering the following domains. Each domain has its own specification file.

> ⚠️ **Scope note:** This reference covers the 7 operational domains listed below (auth, health, caching, TTS, AI feedback, error format, environment). The modulith has **23 modules** (activity, ai, audio, auth, characters, chengyu, foundations, goal-router, grammar, health, mnemonics, observability, phonetic-clusters, progression, quiz, radicals, readers, review, speaking-guardrail, speech-scoring, study, tone-gate, words — pinyin lives under foundations). The machine-readable API surface — **69 route paths** in the OpenAPI spec at [`src/shared/docs/openapi.yaml`](../../src/shared/docs/openapi.yaml), including the tone-gate routes `GET /v1/tone-gate/drills` (public), `GET /v1/tone-gate/status` (`OptionalAuthGuard`) and `POST /v1/tone-gate/attempts` (`OptionalAuthGuard`, multipart; gate scoring orchestrator), declared in `ROUTE_PATTERNS` and implemented in `apps/backend/src/modules/tone-gate/`, the scoring route `POST /v1/speaking/attempts` (`OptionalAuthGuard`, multipart; implemented in `apps/backend/src/modules/speech-scoring/`), the goal-router routes `POST /v1/goal-router/decisions` (`RequireAuthGuard`) and public read-only `GET /v1/goal-router/preview`, declared in `ROUTE_PATTERNS` and implemented in `apps/backend/src/modules/goal-router/`, the study-queue route `GET /v1/study/queue` (`OptionalAuthGuard, RequireToneGateGuard`, implemented in `apps/backend/src/modules/study/`), and the bearer-guarded AI cost snapshot `GET /v1/ai/cost` (`MetricsTokenGuard`, same `METRICS_TOKEN` semantics as `/v1/metrics`; implemented in `apps/backend/src/modules/ai/`) — is captured there. Module-specific endpoint details live there (plus the per-module epic/feature docs); the domain files here document the cross-cutting operational concerns.

## Domain Index

| Domain                | File                               | Endpoints                                 |
| --------------------- | ---------------------------------- | ----------------------------------------- |
| Authentication        | [`auth.md`](auth.md)               | Register, login, refresh, logout, profile |
| Health Check          | [`health.md`](health.md)           | Liveness, readiness, legacy health        |
| Caching Strategy      | [`caching.md`](caching.md)         | TTS and AI feedback caching details       |
| Text-to-Speech        | [`tts.md`](tts.md)                 | TTS audio generation and retrieval        |
| AI Feedback           | [`ai-feedback.md`](ai-feedback.md) | Quiz answer explanations                  |
| Error Format          | [`errors.md`](errors.md)           | Standardized error response schema        |
| Environment Variables | [`env.md`](env.md)                 | Required and optional configuration       |

## Common Patterns

- **Base URL**: All endpoints are relative to `http://localhost:3001/api` (dev) or `https://mandarin-vite-react-ts-production.up.railway.app/api` (production)
- **Auth**: Protected endpoints require `Authorization: Bearer <access_token>` header (optional-auth endpoints proceed as guests without one)
- **Rate Limiting**: Login: 5/min per IP; Quiz: 100/hour per user; AI Feedback: 10/min per user; Passage generation: shared daily AI quota (`IAIQuota.consume`, 429 `QUOTA_EXHAUSTED`) + 5-passage storage cap per user (429 `RATE_LIMIT`)
- **Error Format**: All errors follow the `{ code, message, requestId }` envelope
- **Caching**: TTS (24h TTL), AI Feedback (24h TTL)
