---
purpose: "Epic 32 pack — ActivityEvent Substrate: goal, scope, seam contracts, story table, acceptance criteria, deferrals, edge cases, verification-at-close placeholder"
status: completed
last-verified: 2026-12-17
type: planning
---

# Epic 32: ActivityEvent Substrate

**Status:** completed — closed 2026-12-17 on 32-1–32-7 (evidence:
[`verification-artifact-32-7.md`](verification-artifact-32-7.md))

**Binding text:** [`docs/planning/epics/epic-32.md`](../../planning/epics/epic-32.md) (wins on conflict;
its BR pre-answers and the owner-only default — 24-month TTL hard delete — are adopted below).
Consumers: Epic 37 (guardrail pair), 40 (`pinyin_reveal_logged`), 43 (P6 conversation capture),
44 (`experimentId`/`variant`), 45 (`review_rating` harvest), 47 (KPIs), OI-6
([`open-items-oi-1-10.md`](../../planning/open-items-oi-1-10.md)). **UI: none** — no design note.

## Goal

Land the append-only `ActivityEvent` log — the learning-behavior + AI/analytics truth spine — as a
closed, typed event taxonomy written through one validated, non-blocking write path, on monthly
partitioned storage with a config-tunable 24-month TTL hard delete and a recursive no-PII rule, and
wire the events whose source surfaces belong to closed epics. Future epics (37, 40, 43) get the member
names + Zod schemas only and call the same write path when they emit.

## Scope

**In:**

- The closed taxonomy in `packages/shared-types` (dependency-free): `ACTIVITY_EVENT_TYPES` (13 members,
  `as const`), `ActivityEventType`, `ActivityEventPayloadBase`, per-member payload types, the
  discriminated `ActivityEventInput` union and `ActivityEventRecord`.
- Backend module `apps/backend/src/modules/activity/`: strict Zod discriminated-union schemas
  (`zod` added to `apps/backend/package.json`), recursive no-PII key rejection,
  `ActivityEventRepository` (sole file touching `prisma.activityEvent`), `ActivityService`
  (single non-blocking write path), `ActivityRetentionService`, `ActivityModule` (wired in
  `app.module.ts`).
- `model ActivityEvent` + one hand-written ADDITIVE migration: parent table
  `PARTITION BY RANGE ("createdAt")`, monthly partitions, composite PK `(id, createdAt)`, btree
  indexes `(type, createdAt)` and `(userId, createdAt)`, header + commented reversal; migration
  assertion test.
- Retention: monthly partition ensure (bootstrap, additive) + TTL hard-delete
  (`ACTIVITY_EVENT_TTL_MONTHS`, default `24`, range 12–24), explicit-invocation only.
- Wiring at the closed-epic surfaces (DI through `ActivityModule`): `account_registered`
  (`AuthService.register`), `review_rating` (`ReviewService.recordRating` **after the upsert
  resolves** — never inside the `$transaction`/`afterWrite`), `quiz_completed`
  (`QuizService.completeQuizAttempt`), `gate_passed` (`ToneGateOrchestrator` registered-pass branch
  only), `track_selected` (`GoalRouterService.decideForUser` after `setTrack`).
- Optional `responseMs` (G2) accepted on the review-result POST body and the quiz-complete body and
  carried on `review_rating` / `quiz_completed` payloads, without breaking existing bodies.
- T20 leg-1 capture tags: `conversation_turn` carries validated `lowConfidence` and `redirect`
  booleans (no transcript text).
- 27-1 AC4 carried verification: migration reversal proved on a scratch DB (never the shared dev DB).
- Verification artifact + Tier 1/Tier 2 close evidence.

**Out (and receivers):**

- `AICallLog`, AI-side retention/PII policy, the server-side flag store for `experimentId`/`variant`
  -> epic 34.
- Emitting `speaking_session_logged` / `speaking_zero_output_flagged` -> epic 37 (32 owns names +
  schemas).
- Emitting `pinyin_reveal_logged` -> epic 40.
- Emitting the P6 conversation events + calling the T20 sample capture -> epic 43.
- `review_rating` fitting harvest -> epic 45; T16 FE↔BE parity fixture -> epic 45 AC2 (32 carries the
  server-time anchor only).
- Funnels / KPI computation / `GET /v1/admin/telemetry/kpis` -> epic 47 (funnels deferred by T18/O3).
- Scheduled retention trigger (cron/ops runner) -> epic 33 (32 ships the service + config only; no
  timer, no destructive default run).
- GIN index on `payload` -> not v1 (two btree indexes only).
- Guest telemetry rows (consent-gated) -> none (T12/Q-C, client-side v1); guest-consent UX -> not in
  this epic (Q-N).
- `track_preference_selected` / `track_switch_intent` -> withdrawn (Epic 47 reads Epic 41's
  `PathTransitionEvent`); `PathTransitionEvent` -> epic 41.

## Seam contracts

- **Taxonomy (`packages/shared-types/src/index.ts`)** — `ACTIVITY_EVENT_TYPES` (13, `as const`),
  `ActivityEventType = (typeof ACTIVITY_EVENT_TYPES)[number]`,
  `ActivityEventPayloadBase { experimentId?: string | null; variant?: string | null }`,
  `ActivityEventInput` = discriminated union `{ type: "<member>"; payload: <MemberPayload> }`,
  `ActivityEventRecord = ActivityEventInput & { id: string; userId: string; createdAt: string }`.
  Dependency-free (no `zod` import).

| Member                         | Payload fields beyond base                                                                                                          | Emitter in 32                                        | Consumers          |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------ |
| `conversation_started`         | `sessionId: string`                                                                                                                 | none (schema only)                                   | 43, 47             |
| `conversation_turn`            | `sessionId: string`, `turnIndex: number` (int ≥ 0), `lowConfidence: boolean`, `redirect: boolean`                                   | none (schema only)                                   | 43 (T20 leg-1), 47 |
| `topic_coverage`               | `topicId: string`                                                                                                                   | none (schema only)                                   | 43, 47             |
| `vocab_produced`               | `vocabId: string`                                                                                                                   | none (schema only)                                   | 43, 47             |
| `speaking_session_logged`      | `minutes: number` (0–1440), `promptId?: string`                                                                                     | none (schema only)                                   | 37, 47             |
| `speaking_zero_output_flagged` | `consecutiveZeroWeeks: number` (int ≥ 1)                                                                                            | none (schema only)                                   | 37, 47             |
| `account_registered`           | none (payload = base only; timestamp is the record `createdAt`)                                                                     | `AuthService.register`                               | OI-6, 47           |
| `review_rating`                | `itemType: string`, `itemId: string`, `rating: string`, `skillDimension?: string \| null`, `source?: string`, `responseMs?: number` | `ReviewService.recordRating` (post-commit)           | 45, 47             |
| `pinyin_reveal_logged`         | `surface: string`, `itemId: string`                                                                                                 | none (schema only)                                   | 40, 47             |
| `gate_passed`                  | `attemptNumber: number` (int ≥ 1), `correctPairs: number` (int ≥ 0), `totalPairs: number` (int ≥ 1)                                 | `ToneGateOrchestrator` pass branch (registered only) | OI-6               |
| `quiz_completed`               | `quizType: string`, `passed: boolean`, `totalScore: number`, `maxScore: number`, `accuracy: number`, `responseMs?: number`          | `QuizService.completeQuizAttempt`                    | OI-6, 47           |
| `register_cta_shown`           | `surface: string`                                                                                                                   | none (OI-6 member; **no route exists**)              | OI-6 future funnel |
| `track_selected`               | `track: LearningTrack`, `previousTrack: LearningTrack \| null`, `changed: boolean`, `source: string`                                | `GoalRouterService.decideForUser`                    | 30/47 analytics    |

- **Module `apps/backend/src/modules/activity/`** — `ActivityModule` (Nest, `useFactory` providers,
  no controllers), exports `ActivityService`, `ActivityRetentionService`, `parseActivityEvent`.
  `ActivityService.record(userId: string, event: ActivityEventInput): void` — synchronous,
  fire-and-forget, never throws or delays the caller (validation failure or write failure is logged);
  `drain(): Promise<void>` for tests; `ActivityEventRepository` is the only file touching
  `prisma.activityEvent` (and the only file issuing partition DDL/DML).
- **Zod schemas** — `schemas/activity-event.schema.ts`: strict base + `.strict()` per-member payload
  schemas, discriminated union on `type`, recursive no-PII key rejection (denylist key match at any
  depth, normalized; e.g. `email`, `password`, `passwordHash`, `displayName`, `name`, `phone`,
  `audio`, `f0`, `transcript`, `text`, `message`, `content`, `prompt`, `response`, `token`, `ip`,
  `userAgent`, `cookie`; `sessionId` passes). Unknown `type`, unknown key, PII key and any
  `createdAt`/`timestamp` payload field are rejected. `responseMs` only on `review_rating` and
  `quiz_completed`; `experimentId`/`variant` on every member.
- **Config** — `ACTIVITY_EVENT_TTL_MONTHS` (default `24`; integer 12–24; invalid/out-of-range → `24`
  and warn), read as `config.activity.eventTtlMonths` in
  `apps/backend/src/shared/config/index.ts`; documented in `.env.example`. Only env var added.
- **Table shape** — `model ActivityEvent`: `id String @default(uuid())` (no `@id` attribute — a model
  cannot carry both `@id` and `@@id`), `type String`, `userId String`, `payload Json`,
  `createdAt DateTime @default(now())`; `@@id([id, createdAt])`, `@@index([type, createdAt])`,
  `@@index([userId, createdAt])`; no `@@map` (the table name defaults to the model name
  `ActivityEvent`); no relation to `User`. Migration `20261217130000_add_activity_event` (timestamp
  fixed at write time, after the pending `20261217120000_add_tone_gate_attempt`):
  `CREATE TABLE "ActivityEvent" (…) PARTITION BY RANGE ("createdAt")` with
  `PRIMARY KEY ("id", "createdAt")` and `DEFAULT CURRENT_TIMESTAMP`, monthly partitions
  `"ActivityEvent_YYYY_MM"` for the migration month + next, indexes
  `"ActivityEvent_type_createdAt_idx"` and `"ActivityEvent_userId_createdAt_idx"`, header
  `-- Reviewed migration (Epic 32 / Story 32-2): ADDITIVE-ONLY.`, commented reversal. Server-time
  anchor = the DB default (application code never supplies `createdAt`).
- **Request bodies (no new route, no OpenAPI change)** — `POST /v1/review/result` and the quiz
  complete body accept optional `responseMs` (non-negative finite number; absent stays valid; invalid
  → 400 `VALIDATION_ERROR`). Existing bodies unchanged.
- **Consumers read `ActivityEventRecord`/`ActivityEventInput`** from `packages/shared-types` and,
  when they emit (37, 40, 43), call `ActivityService.record` through `ActivityModule`.

## Stories

One commit per story; scope token `story-32-M` (`feat(story-32-M): …`; docs-only `docs(story-32-M): …`). The pack lands as one commit (`docs(epic-32): add epic-32 story pack`).

| #    | Story                                                                                       | Status    | Commit |
| ---- | ------------------------------------------------------------------------------------------- | --------- | ------ |
| 32-1 | Taxonomy contract (`packages/shared-types`), `zod` dependency, closed-epic Zod schemas      | completed | —      |
| 32-2 | `ActivityEvent` model + additive partitioned migration + assertion test                     | completed | —      |
| 32-3 | Single write path: repository, `ActivityService` (non-blocking, no-PII), module, guard      | completed | —      |
| 32-4 | Retention: partition ensure, TTL config (`ACTIVITY_EVENT_TTL_MONTHS`), retention service    | completed | —      |
| 32-5 | Closed-epic surface wiring + optional `responseMs` on review/quiz bodies                    | completed | —      |
| 32-6 | Taxonomy-only member schemas + fixtures (conversation capture, guardrail pair, pinyin, CTA) | completed | —      |
| 32-7 | Verification artifact & close (incl. 27-1 AC4 scratch-DB reversal, server-time anchor)      | completed | —      |

## Acceptance criteria

- [x] **AC1** BE: `ActivityEvent` table + typed union migrated (additive); single write path enforced
      (no feature writes another's events); write path non-blocking — telemetry never fails or slows
      the request. _Verify: 32-1, 32-2 (assertion test), 32-3 (sole-writer guard + rejecting/delayed
      repository test)._
- [x] **AC2** BE: retention — monthly partition + TTL/archival config; no-PII rule validated on event
      payloads. _Verify: 32-2 (partitions), 32-4 (partition ensure, TTL config, purge rules), 32-3
      (recursive PII-key walker tests), 32-6 (fixture payloads)._
- [x] **AC3** BE: taxonomy includes the P6 conversation events (with T20 low-confidence/redirect
      tags), the guardrail pair, `pinyin_reveal_logged`, `account_registered`, and the OI-6
      conversion-adjacent names (`gate_passed`, `quiz_completed`, `register_cta_shown`); closed list
      authored here. _Verify: 32-1 (13-member const list), 32-5 (`account_registered` wired), 32-6
      (schemas, fixtures, parity test)._
- [x] **AC4** BE: `review_rating` recorded at the `SrsCardState` write path — emitted asynchronously
      after the commit, never inside the SRS transaction; server-time anchor only (no client
      timestamp; registration/rating times come from the record `createdAt`). _Verify: 32-5 (post-
      commit placement test, no-record-inside-`$transaction` test, anchor test)._
- [x] **AC5** BE: T18 amendment — `experimentId`/`variant` accepted on every event payload. _Verify:
      32-1 (base in union + Zod), 32-6 (accepted on all 13 members)._
- [x] **AC6** BE: `account_registered` (OI-6) is a member of the typed union and written through the
      single write path — fixture test asserts no PII in the payload and no guest is ever written.
      _Verify: 32-1, 32-3 (empty-userId drop), 32-5 (fixture test + guest tone-gate pass = zero
      events)._
- [x] **Carried — 27-1 AC4** migration reversal on a scratch DB (separate `DATABASE_URL`; never the
      shared dev DB). _Verify: 32-7 artifact._
- [x] Close: Tier 1 + Tier 2 (backend type-check, `test:full`, backend-audit skill) and the
      verification artifact with the migration + `review_rating` server-time anchor evidence.
      _Verify: 32-7._

## Deferrals

- `AICallLog`, AI-side retention/PII policy, `experimentId`/`variant` flag store -> epic 34.
- Guardrail event emission (`speaking_session_logged`, `speaking_zero_output_flagged`) -> epic 37.
- `pinyin_reveal_logged` emission -> epic 40.
- P6 conversation event emission and the T20 capture caller -> epic 43; RAG-1/FV14 redirect-share
  decision -> epic 43.
- `review_rating` fitting harvest -> epic 45; T16 FE↔BE parity fixture -> epic 45 AC2 (32 carries the
  server-time anchor only; the epic-32 "parity fixture" wording is a 32-side record).
- Funnels/KPI computation -> epic 47 (T18/O3 deferral); `track` switch metrics -> epic 41/47.
- Scheduled retention trigger (cron/ops) -> epic 33 (32 ships service + config; purge is explicit-only).
- GIN index on `payload` -> not v1.
- Guest telemetry rows (consent-gated) -> none (T12/Q-C, client-side v1); guest-consent UX -> not in
  this epic (Q-N).
- `register_cta_shown` emitter / register-CTA surface -> OI-6 future costing feature (no route in 32).

## Edge cases the stories must survive

- **Guest:** no `account_registered` (account-only); a guest tone-gate pass records zero events;
  `ActivityService.record` drops an empty/absent `userId` (warn) — no guest row path exists.
- **Empty:** empty payload valid for `account_registered` only; `conversation_turn` requires both
  boolean tags; missing required field or unknown `type` → dropped + logged (never throws).
- **Error:** repository failure, invalid payload, PII key, unknown key, client timestamp field, or a
  missing partition → logged; the originating request is unaffected (no error, no delay).
- **Loading/blocking:** `record` is synchronous `void`; a slow or rejected write never delays or fails
  the handler; in-flight promises are tracked for `drain()` (tests/shutdown).
- **Offline/DB down:** `record` still returns immediately; failures logged only, no retry queue v1;
  the user-facing write that triggered the event still succeeds.
- **Concurrency:** parallel emits are independent; `drain()` awaits all in-flight writes and does not
  rethrow.

## Verification (at close)

Measured 2026-12-17 on `epic-32-activityevent-substrate` at HEAD `ee79af7d` — the full evidence table
is [`verification-artifact-32-7.md`](verification-artifact-32-7.md).

| Gate   | Command                                                                                      | Result                                                                                                                                                                                        |
| ------ | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tier 1 | `npm run format:check`                                                                       | PASS (exit 0 — all matched files formatted)                                                                                                                                                   |
| Tier 1 | `npm run lint`                                                                               | PASS (exit 0 — frontend 0 errors / 30 pre-existing warnings; backend clean)                                                                                                                   |
| Tier 1 | `npm run lint:css --workspace=@mandarin/frontend`                                            | PASS (exit 0 — 0 errors / 6 pre-existing warnings)                                                                                                                                            |
| Tier 1 | `npm run build`                                                                              | PASS (exit 0 — backend tsc + shared-utils tsc + frontend built)                                                                                                                               |
| Tier 1 | `npm test`                                                                                   | PASS (exit 0 — shared-constants 5 files / 42 tests; shared-utils 3 files / 82 tests; backend/frontend no changed test files)                                                                  |
| Tier 1 | `npm run check:commit-message`                                                               | PASS (`commit messages: 7 checked · 0 finding(s)`)                                                                                                                                            |
| Tier 2 | `npm run test:full`                                                                          | PASS (exit 0 — backend 110 files / 1162 tests; frontend 183 files / 1403 tests)                                                                                                               |
| Tier 2 | `npm run test-storybook --workspace=@mandarin/frontend`                                      | PASS (41 files / 164 tests)                                                                                                                                                                   |
| Tier 2 | `npm run check:registry-stories`                                                             | PASS (`All 40 shared component(s) PASS`)                                                                                                                                                      |
| Tier 2 | `npm run check:module-boundaries`                                                            | PASS                                                                                                                                                                                          |
| Tier 2 | `npm run check:page-inventory`                                                               | PASS (`23 entries (21 conforms, 2 diverges)`)                                                                                                                                                 |
| Tier 2 | `npm run design:lint`                                                                        | PASS (`0 errors, 0 warnings, 0 infos`)                                                                                                                                                        |
| Tier 2 | `npm run typecheck --workspace=@mandarin/backend`                                            | PASS (exit 0)                                                                                                                                                                                 |
| Tier 2 | Gate 11 — frontend-audit                                                                     | N/A (no frontend files changed)                                                                                                                                                               |
| Tier 2 | Gate 12 — backend-audit skill                                                                | PASS after the fix (8 rules PASS; rule 9 doc truth-check: `design.md` 18/19 modules + stale generated blocks — fixed in this close commit)                                                    |
| Tier 2 | `npm run check:doc-links`                                                                    | PASS (`127 current · 127 baseline · 0 new · 0 stale · 744 scanned · ok`; re-run after the close edits: `745 scanned`, same counts)                                                            |
| Tier 2 | `npm run check:design-parity`                                                                | PASS (45 token/var pairs)                                                                                                                                                                     |
| Tier 2 | `npm run check:spine-parity`                                                                 | PASS (91 canonical, 2 override, 48 domain)                                                                                                                                                    |
| Tier 2 | `npm run check:class-catalog`                                                                | PASS (160 classes)                                                                                                                                                                            |
| Tier 2 | `npm run check:load`                                                                         | PASS (always-on 17,722 B; worst path 37,031 B)                                                                                                                                                |
| Tier 2 | `npm run check:solar-parity`                                                                 | PASS (25/25 gate coverage)                                                                                                                                                                    |
| Tier 2 | `npm run validate:radical-content` / `validate:grammar-content` / `validate:chengyu-content` | PASS (21 grammar patterns, 55 idioms)                                                                                                                                                         |
| Tier 2 | `npm run check:closure`                                                                      | PASS (0 dangling)                                                                                                                                                                             |
| Tier 2 | `npm run generate:system-map` → `npm run check:system-map`                                   | PASS after the fix (`docs/README.md` + `docs/coverage.md` match sources)                                                                                                                      |
| Tier 2 | `npm run epic:close -- --check --epic 32`                                                    | PASS (0 findings)                                                                                                                                                                             |
| Tier 2 | `cd apps/backend && npx vitest run src/modules/activity`                                     | PASS — 11 files / 104 tests (schema 17, migration 6, pii 11, repository 2, writer 2, service 9, module 4, retention-config 6, retention-repository 8, retention-service 12, taxonomy-only 27) |
