/**
 * @file apps/backend/src/shared/middleware/errorHandler.ts
 * @description Request-ID middleware (shared with the Nest shell).
 *
 * Story 24-15 (cutover): the Express `errorHandler` middleware is removed —
 * the Express surface is gone and the Nest `AppExceptionFilter` reproduces
 * the envelope byte-for-byte (`src/nest/exception.filter.ts`).
 *
 * Epic 33 / Story 33-1 (D4): a client-supplied `X-Request-Id` is accepted
 * only when it matches `^[A-Za-z0-9._-]{8,64}$` (anti log-injection); anything
 * else gets a fresh UUID. `next()` runs inside the ALS request context so the
 * structured logger lifts `requestId` onto every line emitted in-request.
 */

import { v4 as uuidv4 } from "uuid";
import type { Request, Response, NextFunction } from "express";
import { runWithRequestId } from "../observability/request-context.js";

export const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{8,64}$/;

function resolveRequestId(header: string | string[] | undefined): string {
  const candidate = Array.isArray(header) ? header[0] : header;
  if (typeof candidate === "string" && REQUEST_ID_PATTERN.test(candidate)) {
    return candidate;
  }
  return uuidv4();
}

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const requestId = resolveRequestId(req.headers["x-request-id"]);
  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);
  runWithRequestId(requestId, next);
}
