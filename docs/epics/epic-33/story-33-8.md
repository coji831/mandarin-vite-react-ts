---
purpose: "Story 33-8 — POST /api/v1/client-errors: public, rate-limited (30/min/IP), strict Zod schema, 202 accepted, one structured client_error log line"
status: planned
last-verified: 2026-12-17
type: story
---

# Story 33-8: Client-Error Capture Endpoint

**Status:** planned

## Requirement

**As a** frontend engineer, **I want** a public, rate-limited endpoint that accepts a strict,
PII-safe client error payload and writes one structured log line, **so that** consented client
errors are correlatable by requestId with no new store.

### Acceptance criteria

- [ ] `POST /api/v1/client-errors` (`ROUTE_PATTERNS.clientErrors`) in `modules/observability/`
      (`client-errors-nest.controller.ts` + `client-errors.schema.ts`): public, strict Zod schema
      `{ name <=100, message <=200, route <=120, source: "error" | "unhandledrejection" | "react-boundary", requestId? }`,
      unknown keys rejected; valid -> 202 `{ accepted: true, requestId }`; invalid -> 400
      `BadRequestException({ code: "VALIDATION_ERROR", message })` envelope. _Verify:
      `client-errors-nest.controller.test.ts`._
- [ ] Writes exactly one structured log line per accepted payload: `level: "warn"`,
      `service: "ClientErrors"`, `message: "Client error captured"`, top-level `requestId` (via
      ALS), `event: "client_error"`, `context: { name, message, route, source }`; no store.
      _Verify: controller test asserts one line with requestId._
- [ ] Rate-limited: `CLIENT_ERRORS_LIMITER_CONFIG` (30/min per IP, express-rate-limit) in
      `nest/rate-limit.config.ts`, mounted in `nest/configure-app.ts`; openapi path added. _Verify:
      rate-limit wiring test._
- [ ] `requestId` is echoed from the request's validated `X-Request-Id` (D4) or a fresh id; no auth
      required (guest-safe). _Verify: controller test._

### Rules

- No new store, no third-party SDK — one log line through the P1 logger (BR pre-answer).
- Strict schema + length caps bound line size; public + rate-limited (30/min/IP) guards floods.
- The message is logged as received within the 200-char cap (scrubbing happens on the FE);
  JSON-encoding escapes newlines (no log injection).
- No `AICallLog`, no funnel event, no persistence.

## Verification

| Command                                           | Result       |
| ------------------------------------------------- | ------------ |
| `npm run typecheck --workspace=@mandarin/backend` | TBD at close |
| `npm run lint`                                    | TBD at close |
| `npm test` (changed)                              | TBD at close |
| `npx prettier --check` on touched files           | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: no persistence and no alerting on client errors; the FE capture path that
  posts to this route lands in 33-6.
