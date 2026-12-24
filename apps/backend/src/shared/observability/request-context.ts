/**
 * @file apps/backend/src/shared/observability/request-context.ts
 * @description AsyncLocalStorage request context for log correlation
 * (Epic 33 / Story 33-1, decision D4).
 *
 * `requestIdMiddleware` runs the rest of the request inside
 * `requestContext.run({ requestId }, next)`; the structured JSON logger reads
 * `currentRequestId()` and lifts it to the top-level `requestId` field. The
 * store propagates through Nest DI, promises and timers created in-request.
 */

import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";

export interface RequestContext {
  requestId: string;
  /** Generated here for every request. `requestId` can come from the caller; this never does. */
  chargeKey: string;
}

export const requestContext = new AsyncLocalStorage<RequestContext>();

/** The requestId of the active request, or `undefined` outside a request. */
export function currentRequestId(): string | undefined {
  return requestContext.getStore()?.requestId;
}

/** The charge-once key of the active request, or `undefined` outside a request. */
export function currentChargeKey(): string | undefined {
  return requestContext.getStore()?.chargeKey;
}

/** Run `fn` with `requestId` bound as the active request context. */
export function runWithRequestId<T>(requestId: string, fn: () => T): T {
  return requestContext.run({ requestId, chargeKey: randomUUID() }, fn);
}
