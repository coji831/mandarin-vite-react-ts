/**
 * @file apps/backend/src/modules/observability/client-errors.schema.ts
 * @description Strict Zod schema for the public client-error capture endpoint
 * (Epic 33 / Story 33-8, decisions D17–D18).
 *
 * The payload is PII-safe and strict: `.strict()` rejects unknown keys (e.g.
 * `stack`, `userId`, `email`, `cookies`) and every string is length-capped so
 * the single log line stays bounded. `requestId` is optional and, when present,
 * must match the same `X-Request-Id` format the request-id middleware
 * validates (`^[A-Za-z0-9._-]{8,64}$`).
 */
import { z } from "zod";
import { REQUEST_ID_PATTERN } from "../../shared/middleware/errorHandler.js";

/** Closed set of capture sources mirrored by the frontend capture path. */
export const CLIENT_ERROR_SOURCES = ["error", "unhandledrejection", "react-boundary"] as const;

type ClientErrorSource = (typeof CLIENT_ERROR_SOURCES)[number];

export const clientErrorSourceSchema: z.ZodType<ClientErrorSource> = z.enum(CLIENT_ERROR_SOURCES);

export const clientErrorPayloadSchema = z
  .object({
    name: z.string().min(1).max(100),
    message: z.string().min(1).max(200),
    route: z.string().min(1).max(120),
    source: clientErrorSourceSchema,
    requestId: z.string().regex(REQUEST_ID_PATTERN).optional(),
  })
  .strict();

export type ClientErrorPayload = z.infer<typeof clientErrorPayloadSchema>;
