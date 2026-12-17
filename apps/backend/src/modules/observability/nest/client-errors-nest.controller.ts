/**
 * @file apps/backend/src/modules/observability/nest/client-errors-nest.controller.ts
 * @description NestJS controller for the public client-error capture endpoint
 * (Epic 33 / Story 33-8, decision D18).
 *
 * Route: `POST /api/v1/client-errors` (`ROUTE_PATTERNS.clientErrors`, mounted
 * under the `/api` global prefix). Public and guest-safe — no auth guard.
 *   - Invalid body → **400** `BadRequestException({ code: "VALIDATION_ERROR",
 *     message })`; the global `AppExceptionFilter` adds `requestId`.
 *   - Valid body → exactly ONE structured log line through the JSON logger:
 *     `level: "warn"`, `service: "ClientErrors"`, `message: "Client error
 *     captured"`, top-level `requestId` (via ALS; lifted from the `context`
 *     fallback when no ALS store is active), `event: "client_error"`,
 *     `context: { name, message, route, source }` — and **202**
 *     `{ accepted: true, requestId }`.
 *
 * No store, no persistence, no alert on client errors. The response
 * `requestId` is the request's validated `X-Request-Id` (set by
 * `requestIdMiddleware` on `req.requestId`) or a fresh UUID.
 */

import { BadRequestException, Body, Controller, HttpCode, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { v4 as uuidv4 } from "uuid";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { createLogger } from "../../../shared/utils/logger.js";
import { clientErrorPayloadSchema } from "../client-errors.schema.js";

/** `POST /api/v1/client-errors` response body. */
export interface ClientErrorResponse {
  accepted: true;
  requestId: string;
}

/**
 * Decorator paths must stay literal strings so the route-inventory scanner
 * (`nest/guards/__tests__/optional-auth-coverage.test.ts`) can read them.
 * This invariant pins the literal to `ROUTE_PATTERNS.clientErrors` and fails
 * fast on drift.
 */
const CLIENT_ERRORS_ROUTE_PATH = "/v1/client-errors";
if (ROUTE_PATTERNS.clientErrors !== CLIENT_ERRORS_ROUTE_PATH) {
  throw new Error(
    `Failed to initialize client-errors route: ROUTE_PATTERNS.clientErrors "${ROUTE_PATTERNS.clientErrors}" does not match "${CLIENT_ERRORS_ROUTE_PATH}"`,
  );
}

const logger = createLogger("ClientErrors");

@Controller("v1")
export class ClientErrorsNestController {
  /**
   * POST /api/v1/client-errors — strict schema validation, one `client_error`
   * log line, 202 `{ accepted: true, requestId }`.
   */
  @Post("client-errors")
  @HttpCode(202)
  captureClientError(@Body() body: unknown, @Req() req: Request): ClientErrorResponse {
    const parsed = clientErrorPayloadSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to capture client error",
      });
    }

    const requestId = req.requestId ?? uuidv4();
    const { name, message, route, source } = parsed.data;

    // The explicit `requestId` in the context is lifted to the top-level
    // `requestId` field by the structured logger when the ALS store is empty
    // (in-request, the ALS value set by `requestIdMiddleware` wins and is the
    // same id).
    logger.event("warn", "client_error", "Client error captured", {
      name,
      message,
      route,
      source,
      requestId,
    });

    return { accepted: true, requestId };
  }
}
