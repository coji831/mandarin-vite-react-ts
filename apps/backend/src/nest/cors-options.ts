/**
 * @file apps/backend/src/nest/cors-options.ts
 * @description CORS allowlist and allowed headers for the NestJS shell
 * (Story 24-2 + 24-3).
 *
 * Extracted from `configure-app.ts` so the preflight contract for the scoring
 * POSTs (`Idempotency-Key`, Epic 31 / Story 31-2) and for the request
 * correlation header (`X-Request-Id`, Epic 33 / Story 33-6) is tested against
 * the real options rather than a copy.
 */
import type { CorsOptions } from "@nestjs/common/interfaces/external/cors-options.interface.js";
import { config } from "../shared/config/index.js";

/** CORS — explicit origin allowlist (frontendUrl + local dev ports + preview hosts). */
const allowedOrigins: string[] = [
  config.frontendUrl, // Production frontend (from FRONTEND_URL env var)
  "http://localhost:5173", // Local Vite dev server
  "http://localhost:5174", // Local Vite dev server (fallback port)
  "http://localhost:3000", // Alternative local port
];

/**
 * Request headers accepted on cross-origin calls — `Idempotency-Key` guards the
 * scoring POSTs; `X-Request-Id` carries the client/backend correlation id;
 * `X-Device-Id` + `X-Client-Fingerprint` feed the server-derived AI guest key
 * (`resolveAIGuestKey`, Epic 34 / Story 34-5).
 */
export const CORS_ALLOWED_HEADERS: string[] = [
  "Content-Type",
  "Authorization",
  "Idempotency-Key",
  "X-Request-Id",
  "X-Device-Id",
  "X-Client-Fingerprint",
];

export const corsOptions: CorsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    // Allow requests with no origin (mobile apps, Postman, server-to-server)
    if (!origin) {
      return callback(null, true);
    }

    // Check if origin is explicitly whitelisted
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // Allow Vercel preview deployments (*.vercel.app)
    if (origin.endsWith(".vercel.app")) {
      return callback(null, true);
    }

    // Allow Railway preview deployments (*.up.railway.app)
    if (origin.endsWith(".up.railway.app")) {
      return callback(null, true);
    }

    // Reject all other origins
    callback(null, false);
  },
  credentials: true, // Required for cookie-based auth
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: CORS_ALLOWED_HEADERS,
};
