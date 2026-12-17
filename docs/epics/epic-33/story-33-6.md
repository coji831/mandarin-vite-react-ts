---
purpose: "Story 33-6 — Frontend X-Request-Id propagation, root AppErrorBoundary + fallback, consent-gated PII-safe global error capture (window.onerror/unhandledrejection)"
status: planned
last-verified: 2026-12-17
type: story
---

# Story 33-6: RequestId Propagation, Root ErrorBoundary & Global Error Capture

**Status:** planned

## Requirement

**As a** user and maintainer, **I want** a global ErrorBoundary with a fallback screen and
consent-gated, PII-safe capture of uncaught client errors carrying the requestId, **so that** a
crash still shows a usable page and errors are traceable without collecting personal data.

### Acceptance criteria

- [ ] `packages/shared-types/src/index.ts`: `NormalizedError` gains `requestId?: string`. _Verify:
      consumer typecheck._
- [ ] `apps/frontend/src/shared/api/axiosClient.ts` sets `X-Request-Id: crypto.randomUUID()` on
      requests when absent and reads/echoes `x-request-id` into `NormalizedError.requestId`; backend
      `CORS_ALLOWED_HEADERS` (`apps/backend/src/nest/cors-options.ts`) adds `"X-Request-Id"`.
      _Verify: `axiosClient.test.ts` + cors test._
- [ ] `main.tsx`: `<StrictMode><AppErrorBoundary><App/></AppErrorBoundary></StrictMode>`;
      `shared/errors/AppErrorBoundary.tsx` (class: `getDerivedStateFromError` + `componentDidCatch`,
      source `react-boundary`) renders fallback `PageShell archetype="empty" as="main"` ->
      `PageStack size="default"` -> `ErrorScreen headingLevel="h1" retryLabel="Reload page" title="Something went wrong" error="Something went wrong while showing this page. Reloading usually fixes it." onRetry={() => window.location.reload()}`;
      no router dependency, fallback never throws. _Verify: `AppErrorBoundary.test.tsx`._
- [ ] `shared/errors/{errorCaptureConsent.ts,clientErrorCapture.ts,globalErrorCapture.ts}`: consent
      key `mandarin:error-capture-consent:v1`, values `"granted" | "denied"`, absent = undecided =
      deny, storage read throws -> deny; consent checked at event time (no pre-consent buffer);
      payload strict `{ name <=100, message <=200 scrubbed, route = location.pathname <=120, source: "error" | "unhandledrejection" | "react-boundary", requestId }`
      (no stack, no user id, no text, no cookies, no DOM); transport
      `apiClient.post(ROUTE_PATTERNS.clientErrors, payload, { _skipRetry: true, headers: { "X-Request-Id": requestId } })`
      fire-and-forget; dedupe identical `name+message` within 60 s, cap 5/session; `window` `error` +
      `unhandledrejection` listeners installed once from `main.tsx` (StrictMode guard). _Verify:
      `clientErrorCapture.test.ts`, `errorCaptureConsent.test.ts`, `globalErrorCapture.test.ts`._
- [ ] Shared `ErrorScreen`: additive `headingLevel?: "h1" | "h2"` (default `"h2"`) and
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

| Command                                 | Result       |
| --------------------------------------- | ------------ |
| `npm run lint`                          | TBD at close |
| `npm run build`                         | TBD at close |
| `npm test` (changed)                    | TBD at close |
| `npm run check:registry-stories`        | TBD at close |
| `npx prettier --check` on touched files | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: the consent banner surface lands in 33-7; the `POST /api/v1/client-errors`
  endpoint lands in 33-8; frontend `console.*` hygiene is out of scope.
