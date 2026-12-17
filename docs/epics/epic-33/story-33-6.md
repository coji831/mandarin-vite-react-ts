---
purpose: "Story 33-6 — Frontend X-Request-Id propagation, root AppErrorBoundary + fallback, consent-gated PII-safe global error capture (window.onerror/unhandledrejection)"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 33-6: RequestId Propagation, Root ErrorBoundary & Global Error Capture

**Status:** completed

## Requirement

**As a** user and maintainer, **I want** a global ErrorBoundary with a fallback screen and
consent-gated, PII-safe capture of uncaught client errors carrying the requestId, **so that** a
crash still shows a usable page and errors are traceable without collecting personal data.

### Acceptance criteria

- [x] `packages/shared-types/src/index.ts`: `NormalizedError` gains `requestId?: string`. _Verify:
      consumer typecheck._
- [x] `apps/frontend/src/shared/api/axiosClient.ts` sets `X-Request-Id: crypto.randomUUID()` on
      requests when absent and reads/echoes `x-request-id` into `NormalizedError.requestId`; backend
      `CORS_ALLOWED_HEADERS` (`apps/backend/src/nest/cors-options.ts`) adds `"X-Request-Id"`.
      _Verify: `axiosClient.test.ts` + cors test._
- [x] `main.tsx`: `<StrictMode><AppErrorBoundary><App/></AppErrorBoundary></StrictMode>`;
      `shared/errors/AppErrorBoundary.tsx` (class: `getDerivedStateFromError` + `componentDidCatch`,
      source `react-boundary`) renders fallback `PageShell archetype="empty" as="main"` ->
      `PageStack size="default"` -> `ErrorScreen headingLevel="h1" retryLabel="Reload page" title="Something went wrong" error="Something went wrong while showing this page. Reloading usually fixes it." onRetry={() => window.location.reload()}`;
      no router dependency, fallback never throws. _Verify: `AppErrorBoundary.test.tsx`._
- [x] `shared/errors/{errorCaptureConsent.ts,clientErrorCapture.ts,globalErrorCapture.ts}`: consent
      key `mandarin:error-capture-consent:v1`, values `"granted" | "denied"`, absent = undecided =
      deny, storage read throws -> deny; consent checked at event time (no pre-consent buffer);
      payload strict `{ name <=100, message <=200 scrubbed, route = location.pathname <=120, source: "error" | "unhandledrejection" | "react-boundary", requestId }`
      (no stack, no user id, no text, no cookies, no DOM); transport
      `apiClient.post(ROUTE_PATTERNS.clientErrors, payload, { _skipRetry: true, headers: { "X-Request-Id": requestId } })`
      fire-and-forget; dedupe identical `name+message` within 60 s, cap 5/session; `window` `error` +
      `unhandledrejection` listeners installed once from `main.tsx` (StrictMode guard). _Verify:
      `clientErrorCapture.test.ts`, `errorCaptureConsent.test.ts`, `globalErrorCapture.test.ts`._
- [x] Shared `ErrorScreen`: additive `headingLevel?: "h1" | "h2"` (default `"h2"`) and
      `retryLabel?: string` (default `"Try Again"`); `Icon name="alert"` replaces `⚠️`;
      `role="alert"` on the message block; registry row states `["error", "edge"]`, new `Edge` story
      export, first unit test. _Verify: `ErrorScreen.test.tsx` + `npm run check:registry-stories`._

### Rules

- Default-deny until opt-in (EDPB Art 5(3), Consent Mode Basic) — no data leaves before a choice.
- PII-safe payload only (no stack, no identifiers, pathname only — no query/hash); capture failures
  are swallowed (`_skipRetry`, dedupe, 5/session cap) — no unhandled-rejection loop.
- The capture endpoint lands in 33-8; `ROUTE_PATTERNS.clientErrors` is already declared in 33-1.
- No new generic component, no new token/CSS; spine components imported directly, never re-exported
  through the barrel; `AppErrorBoundary` is a host (no registry row, no page-inventory row —
  `HubErrorBoundary` precedent).
- User Preview Gate adopted 2026-12-17: `headingLevel`, `retryLabel`, `Icon name="alert"`,
  `role="alert"` on the message block, brief fallback copy.

## Verification

| Command                                                                                                                                                      | Result                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run lint`                                                                                                                                               | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                                                  |
| `npm run lint:css --workspace=@mandarin/frontend`                                                                                                            | Pass — 0 errors (6 pre-existing warnings in `SandhiDrill.css`; no CSS touched)                                                                                       |
| `npm run build`                                                                                                                                              | Pass — workspaces build: frontend `tsc -b && vite build`, backend `tsc -p tsconfig.build.json`, shared-utils                                                         |
| `cd apps/frontend && npx vitest run src/shared/errors src/shared/components/ErrorScreen src/shared/api/__tests__/axiosClient.test.ts --project='!storybook'` | Pass — 6 files / 60 tests                                                                                                                                            |
| `npm test` (changed)                                                                                                                                         | Pass — frontend 148 files / 1066 tests; backend `npx vitest run --changed` 9 files / 146 tests; shared-constants 6 files / 44 tests; shared-utils 3 files / 82 tests |
| `cd apps/backend && npx vitest run src/nest/__tests__/cors-idempotency-header.test.ts`                                                                       | Pass — 2 tests (Idempotency-Key + X-Request-Id preflights)                                                                                                           |
| `npm run check:registry-stories`                                                                                                                             | Pass — all 40 shared components pass; `ErrorScreen` states `error, edge`                                                                                             |
| `npm run check:module-boundaries`                                                                                                                            | Pass — 0 violations, naming guard clean                                                                                                                              |
| `npm run check:closure`                                                                                                                                      | Pass — 0 genuinely dangling (no CSS touched)                                                                                                                         |
| `npm run design:lint`                                                                                                                                        | Pass — 0 errors, 0 warnings                                                                                                                                          |
| `npm run design-audit`                                                                                                                                       | Pinned baseline 271 errors / 391 warnings (gate 9 parked, known-red); 0 findings in touched TSX files                                                                |
| `npm run format:check:changed` (`npx prettier --write` on touched files)                                                                                     | Pass — 20 changed files vs HEAD, every changed file formatted                                                                                                        |

## Status

- Commits: `feat(story-33-6): requestid, error boundary, pii-safe capture` —
  `packages/shared-types/src/api.ts` (`NormalizedError.requestId?: string`, re-exported through
  `src/index.ts`); `shared/api/axiosClient.ts` (`X-Request-Id` request interceptor with
  `crypto.randomUUID()` + safe fallback, response/error interceptor attaches the echoed
  `x-request-id` or the sent header to `NormalizedError.requestId`, exported `generateRequestId`);
  `apps/backend/src/nest/cors-options.ts` (`X-Request-Id` in `CORS_ALLOWED_HEADERS`);
  new `shared/errors/{errorCaptureConsent.ts,clientErrorCapture.ts,globalErrorCapture.ts,AppErrorBoundary.tsx,index.ts}`;
  `main.tsx` (`AppErrorBoundary` wrap + `installGlobalErrorCapture()` once);
  `shared/components/ErrorScreen/ErrorScreen.tsx` (additive `headingLevel` + `retryLabel`,
  `Icon name="alert"`, `role="alert"` message block, `tracking-tight` heading),
  `ErrorScreen.stories.tsx` (`Edge` story + argTypes), `.github/component-registry.json`
  (`ErrorScreen` states `["error", "edge"]`); tests `shared/errors/__tests__/*`,
  `ErrorScreen/__tests__/ErrorScreen.test.tsx`, updated `axiosClient.test.ts` and
  `cors-idempotency-header.test.ts`.
- Not done / limitations: the consent banner surface + `AppLayout` host land in 33-7; the
  `POST /api/v1/client-errors` endpoint lands in 33-8; frontend `console.*` hygiene is out of scope.
  `packages/shared-types/src/index.ts` re-exports `./api`, so `NormalizedError.requestId` is declared
  at the type's definition site (`api.ts`) and flows through the index export. Capture dedupe/session
  cap state is in-memory (resets on reload; no storage writes). `npm run design-audit` full run is the
  pinned known-red baseline (271 errors / 391 warnings; gate 9 parked) — no findings in touched files.
