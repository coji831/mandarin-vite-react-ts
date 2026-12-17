---
purpose: "Story 33-8 — POST /api/v1/client-errors: public, rate-limited (30/min/IP), strict Zod schema, 202 accepted, one structured client_error log line"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 33-8: Client-Error Capture Endpoint

**Status:** completed

## Requirement

**As a** frontend engineer, **I want** a public, rate-limited endpoint that accepts a strict,
PII-safe client error payload and writes one structured log line, **so that** consented client
errors are correlatable by requestId with no new store.

### Acceptance criteria

- [x] `POST /api/v1/client-errors` (`ROUTE_PATTERNS.clientErrors`) in `modules/observability/`
      (`client-errors-nest.controller.ts` + `client-errors.schema.ts`): public, strict Zod schema
      `{ name <=100, message <=200, route <=120, source: "error" | "unhandledrejection" | "react-boundary", requestId? }`,
      unknown keys rejected; valid -> 202 `{ accepted: true, requestId }`; invalid -> 400
      `BadRequestException({ code: "VALIDATION_ERROR", message })` envelope. _Verify:
      `client-errors-nest.controller.test.ts`._
- [x] Writes exactly one structured log line per accepted payload: `level: "warn"`,
      `service: "ClientErrors"`, `message: "Client error captured"`, top-level `requestId` (via
      ALS), `event: "client_error"`, `context: { name, message, route, source }`; no store.
      _Verify: controller test asserts one line with requestId._
- [x] Rate-limited: `CLIENT_ERRORS_LIMITER_CONFIG` (30/min per IP, express-rate-limit) in
      `nest/rate-limit.config.ts`, mounted in `nest/configure-app.ts`; openapi path added. _Verify:
      rate-limit wiring test._
- [x] `requestId` is echoed from the request's validated `X-Request-Id` (D4) or a fresh id; no auth
      required (guest-safe). _Verify: controller test._

### Rules

- No new store, no third-party SDK — one log line through the P1 logger (BR pre-answer).
- Strict schema + length caps bound line size; public + rate-limited (30/min/IP) guards floods.
- The message is logged as received within the 200-char cap (scrubbing happens on the FE);
  JSON-encoding escapes newlines (no log injection).
- No `AICallLog`, no funnel event, no persistence.

## Verification

| Command                                                                                                                                                                                   | Result                                                                                                                 |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                                                         | Pass — 0 errors                                                                                                        |
| `npm run lint`                                                                                                                                                                            | Pass — 0 errors (30 pre-existing frontend warnings)                                                                    |
| `npm test` (changed)                                                                                                                                                                      | Pass — backend 4 files / 44 tests, shared-constants 6 files / 44 tests, shared-utils 3 files / 82 tests; frontend none |
| `cd apps/backend && npx vitest run src/modules/observability src/nest`                                                                                                                    | Pass — 14 files / 134 tests                                                                                            |
| `cd apps/backend && npx vitest run src/modules/observability src/nest src/modules/goal-router/__tests__/goal-router-openapi.test.ts src/shared/middleware/__tests__/errorHandler.test.ts` | Pass — 16 files / 154 tests                                                                                            |
| `npm run format:check:changed` (`npx prettier --write` on touched files)                                                                                                                  | Pass — 11 changed files vs HEAD, every changed file formatted                                                          |
| `npm run build`                                                                                                                                                                           | Pass — workspaces build: backend `tsc -p tsconfig.build.json` + openapi copy, frontend `tsc -b && vite build`          |
| `npm run check:module-boundaries`                                                                                                                                                         | Pass — 0 violations, naming guard clean                                                                                |

## Status

- Commits: `feat(story-33-8): client-error capture endpoint` —
  new `apps/backend/src/modules/observability/client-errors.schema.ts` (strict Zod payload:
  `name <=100`, `message <=200`, `route <=120`, closed `source` enum, optional `requestId` bounded
  by the shared `X-Request-Id` pattern; unknown keys rejected) and
  `nest/client-errors-nest.controller.ts` (`@Controller("v1")` + `@Post("client-errors") @HttpCode(202)`,
  path pinned to `ROUTE_PATTERNS.clientErrors`, no auth guard; valid payload emits one
  `event: "client_error"` warn line via `createLogger("ClientErrors")` with top-level `requestId`
  and returns 202 `{ accepted: true, requestId }`; invalid payload throws
  `BadRequestException({ code: "VALIDATION_ERROR", message: "Failed to capture client error" })`
  serialized with `requestId` by `AppExceptionFilter`); registered in
  `observability.module.ts`; `CLIENT_ERRORS_LIMITER_CONFIG` + `rateLimitClientErrors`
  (30/min per IP) in `nest/rate-limit.config.ts`, mounted path-scoped on
  `/api/v1/client-errors` in `nest/configure-app.ts`; `shared/docs/openapi.yaml` adds
  `ClientErrorRequest` / `ClientErrorResponse` schemas + the `/v1/client-errors` path (202/400/429)
  and updates the route-path count to 63 (goal-router openapi count test updated); tests
  `nest/__tests__/client-errors-nest.controller.test.ts`, `__tests__/client-errors-openapi.test.ts`,
  and updated `__tests__/observability.module.test.ts`.
- Not done / limitations: no persistence, no store and no alerting on client errors (strictly one
  log line); the operations/docs truth pass lands in 33-9 and the verification artifact/close in
  33-10. Scope is covered by unit + wiring tests (controller + supertest limiter) — no DB-backed
  integration test was added because the endpoint touches no database. The openapi header count
  moved 62 -> 63 paths (19 modules unchanged); `apps/backend/docs/api/README.md` still carries its
  pre-existing stale path count, left to the 33-9 docs truth pass. No `console.*` in backend
  `src`; no Prisma/schema changes; no cross-module imports.
