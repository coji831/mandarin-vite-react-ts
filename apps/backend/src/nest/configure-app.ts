/**
 * @file apps/backend/src/nest/configure-app.ts
 * @description Shared NestJS shell app configuration (Story 24-2 + 24-3).
 *
 * Applies the Express-platform-adapter middleware configuration: `trust proxy
 * 1`, the `/api` global prefix, the CORS allowlist, body parsers, cookie
 * parsing, the requestId middleware, per-route rate limiting, `/api-docs`
 * swagger (24-15) and graceful shutdown hooks.
 *
 * Extracted so the dev entry (`main.ts`) and the route-parity harness
 * (`tests/integration/nest/route-parity.test.ts`) configure the app through
 * the SAME code path — the harness therefore verifies the exact production
 * shell boot shape and the two can never drift.
 *
 * Nest's built-in body parser is disabled (`bodyParser: false` at
 * `NestFactory.create`) so `express.json()` + `express.urlencoded` here are
 * the single authoritative parser config. The global `ExceptionFilter` + the
 * Express error bridge are wired separately (`AppModule` /
 * `mountExpressErrorBridge`).
 */

import type { INestApplication } from "@nestjs/common";
import cookieParser from "cookie-parser";
import express, { type Express } from "express";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "../shared/docs/openapi.js";
import { accessLogMiddleware } from "./access-log.middleware.js";
import { corsOptions } from "./cors-options.js";
import { requestIdMiddleware } from "./request-id.middleware.js";
import {
  EXAM_PREP_LIMITED_PATHS,
  rateLimitAssistantFeedback,
  rateLimitAuth,
  rateLimitClientErrors,
  rateLimitExamPrep,
  rateLimitMnemonics,
  rateLimitQuizFeedback,
  rateLimitReadersByAuth,
  rateLimitWordsByAuth,
  identifyForRateLimit,
} from "./rate-limit.config.js";

/**
 * Apply the NestJS shell's shared middleware / routing configuration to an
 * app instance.
 */
export function configureNestShellApp(app: INestApplication): void {
  // Trust Railway's proxy — required for the rate limiter to read the real
  // client IP from X-Forwarded-For. Railway edge proxy is always 1 hop away.
  app.getHttpAdapter().getInstance().set("trust proxy", 1);

  // Express mounts routes under /api — mirror with the global prefix.
  app.setGlobalPrefix("api");

  // CORS — explicit origin allowlist (exact origins only: see
  // `cors-options.ts`). Mounted before the body parsers so
  // error responses also carry CORS headers. Options live in `cors-options.ts`
  // so the preflight contract (`Idempotency-Key`) is tested against the real
  // config.
  app.enableCors(corsOptions);

  // Body parsers after CORS so error responses always include CORS headers —
  // `express.json()` + `express.urlencoded({ extended: true })`. Nest's
  // built-in parser is disabled (`bodyParser: false` at NestFactory.create) so
  // this is the single authoritative body-parser config; oversized bodies fail
  // with the same 413 + envelope (see route-parity harness).
  const expressApp = app.getHttpAdapter().getInstance() as Express;
  expressApp.use(express.json());
  expressApp.use(express.urlencoded({ extended: true }));

  // Cookie parser for httpOnly cookie-based auth (parity now, harmless).
  app.use(cookieParser());

  // Request ID middleware — req.requestId + X-Request-Id response header
  // (parity with requestIdMiddleware in shared/middleware/errorHandler.ts).
  app.use(requestIdMiddleware);

  // Access log + request metrics (Epic 33 / Story 33-2) — after requestId so
  // every line carries the requestId, before the rate limiters so 429s are
  // logged and recorded. Probe/docs paths are excluded inside the middleware.
  app.use(accessLogMiddleware);

  // Rate-limit parity — `words` is mounted path-scoped (60/min user, 20/min
  // guest), `auth` mounts the shared brute-force limiter on `/register` +
  // `/login` (5/min per IP), `mnemonics` mounts the per-method limiters (GET
  // 60, POST 10, PUT 30, DELETE 30 /min per user), and `readers` mounts the
  // passage-GET limiters (60/min user, 20/min guest) on `/v1/readers/passages`
  // — the dispatcher is GET-only so the passage-audio POST and the
  // sessions/bookmarks routes stay un-limited exactly like the previous
  // surface. Each honors the same per-route config + real-IP via trust proxy.
  // Readers' generate gate is the shared daily AI quota
  // (`IAIQuota.consume`) plus the 5-passage storage cap
  // (`ReadersService.checkStorageLimit`); no express-rate-limit on that route.
  // A local walk or smoke run makes more requests a minute than a person does. Never in production, and
  // never under test: the limiter tests run with the same local env file.
  const limitsOff =
    process.env.RATE_LIMIT_OFF === "true" &&
    !["production", "test"].includes(process.env.NODE_ENV ?? "");
  if (!limitsOff) {
    expressApp.use(["/api/v1/words", "/api/v1/readers/passages"], identifyForRateLimit);
    expressApp.use("/api/v1/words", rateLimitWordsByAuth);
    expressApp.use("/api/v1/auth/register", rateLimitAuth);
    expressApp.use("/api/v1/auth/login", rateLimitAuth);
    expressApp.use("/api/v1/mnemonics", rateLimitMnemonics);
    expressApp.use("/api/v1/readers/passages", rateLimitReadersByAuth);
    // Quiz AI-feedback limiter (10/min per IP) — path-scoped so it guards only
    // the POST /v1/quiz/feedback route.
    expressApp.use("/api/v1/quiz/feedback", rateLimitQuizFeedback);
    // Assistant feedback limiter (10/min per IP, Epic 42 / Story 42-6) — path-scoped so it guards
    // only the POST /v1/assistant/feedback route.
    expressApp.use("/api/v1/assistant/feedback", rateLimitAssistantFeedback);
    // Client-error capture limiter (30/min per IP, Epic 33 / Story 33-8) —
    // path-scoped to the public POST /v1/client-errors route.
    expressApp.use("/api/v1/client-errors", rateLimitClientErrors);
    // Exam-prep limiter (20/min per IP, Epic 46) — path-scoped to the four public POST routes
    // (mocks/start, mocks/submit, predictions, summaries); GET attempts is authenticated and unlimited.
    for (const path of EXAM_PREP_LIMITED_PATHS) {
      expressApp.use(path, rateLimitExamPrep);
    }

    // Swagger (24-15): mounts the `/api-docs` UI + `/api-docs.json` spec
    // (swagger-ui-express) on the Express adapter before the error bridge. The
    // spec is `src/shared/docs/openapi.yaml` (reconciled at 24-15 to the real
    // Nest route set).
  }

  expressApp.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  expressApp.get("/api-docs.json", (_req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.send(swaggerSpec);
  });

  // Graceful shutdown (Redis quit wiring lands in a later story).
  app.enableShutdownHooks();
}
