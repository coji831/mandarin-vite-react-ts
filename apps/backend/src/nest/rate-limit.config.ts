/**
 * @file apps/backend/src/nest/rate-limit.config.ts
 * @description Shared `express-rate-limit` configs for the Nest shell
 * (Story 24-3 — HTTP-Layer Parity).
 *
 * `express-rate-limit` (`^8.5.2`, already a dependency) is RETAINED and
 * mounted on the Nest Express adapter via `app.use`. `@nestjs/throttler` is
 * REJECTED (decision recorded in the story IMP): porting each per-route
 * config would rewrite key generation, trust-proxy handling, and the
 * response shape with a high parity-drift risk, while retaining
 * express-rate-limit gives exact parity with zero rewrite. The parity
 * harness (429 status + envelope) is the regression gate.
 *
 * `trust proxy 1` is enabled (configure-app.ts) so the limiter reads the real
 * client IP from `X-Forwarded-For` behind Railway's edge proxy.
 *
 * Config markers:
 *   - **[APPLIED]** — mounted on the shell now (the only ported route with a
 *     per-route limiter today is `words`).
 *   - **[INFRA]** — declared here but applied in later stories when those
 *     modules are ported (auth brute-force → 24-6; readers → 24-12), copying
 *     whatever is current then.
 *   - **[TEST]** — low-limit configs backing the parity harness's seeded 429
 *     route.
 */

import { rateLimit, ipKeyGenerator, type Options } from "express-rate-limit";
import { JwtService } from "../shared/infrastructure/security/JwtService.js";
import { attachAuthUser, resolveAccessToken } from "./guards/auth-guard.shared.js";
import type { NextFunction, Request, Response } from "express";

/** Configs are passed to `rateLimit()` which accepts `Partial<Options>`. */
type LimiterConfig = Partial<Options>;

const jwt = new JwtService();

// ── who is asking ──────────────────────────────────────────────────────────

/**
 * The limiters run before the Nest guards, so they must read the token themselves: without this every
 * signed-in reader was held to the guest limit. A missing or bad token stays a guest.
 */
export function identifyForRateLimit(req: Request, _res: Response, next: NextFunction): void {
  const token = resolveAccessToken(req);
  if (token) {
    try {
      attachAuthUser(req, jwt.verifyAccessToken(token));
    } catch {
      // Not a valid token: the guard refuses it later where a user is required.
    }
  }
  next();
}

// ── words — [APPLIED] ──────────────────────────────────────────────────────

/** Words GET limiter — 60 req/min per user. */
export const WORDS_GET_LIMITER_CONFIG: LimiterConfig = {
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  // `req.userId || ipKeyGenerator(req.ip || "unknown")` — the helper avoids
  // express-rate-limit's ERR_ERL_KEY_GEN_IPV6 validation (same as the
  // mnemonics/readers configs). Story 24-15: the bare `req.ip` form in a
  // custom keyGenerator is rejected by the library (IPv6-bypass guard), which
  // would crash the production boot.
  keyGenerator: (req: Request) => req.userId || ipKeyGenerator(req.ip || "unknown"),
  message: {
    error: "Too many requests. Please wait a moment.",
    code: "RATE_LIMIT",
  },
  standardHeaders: true,
  legacyHeaders: false,
};

/** Words guest GET limiter — 20 req/min per IP. */
export const WORDS_GUEST_GET_LIMITER_CONFIG: LimiterConfig = {
  windowMs: 60 * 1000, // 1 minute
  max: 20,
  keyGenerator: (req: Request) => ipKeyGenerator(req.ip || "unknown"),
  message: {
    error: "Too many requests. Please wait a moment.",
    code: "RATE_LIMIT",
  },
  standardHeaders: true,
  legacyHeaders: false,
};

const wordsGetLimiter = rateLimit(WORDS_GET_LIMITER_CONFIG);
const wordsGuestGetLimiter = rateLimit(WORDS_GUEST_GET_LIMITER_CONFIG);

/** Route-level middleware: stricter limit for guests. */
export function rateLimitWordsByAuth(req: Request, res: Response, next: NextFunction): void {
  if (req.userId) {
    wordsGetLimiter(req, res, next);
  } else {
    wordsGuestGetLimiter(req, res, next);
  }
}

// ── auth — [INFRA] (applied in 24-6) ──────────────────────────────────────

/** Auth brute-force limiter — 5 req/min per IP (login/register). */
export const AUTH_LIMITER_CONFIG: LimiterConfig = {
  windowMs: 60 * 1000, // 1 minute
  max: 5,
  message: {
    error: "Too Many Requests",
    code: "RATE_LIMIT_EXCEEDED",
    message: "Too many authentication attempts. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
};

/**
 * Auth brute-force limiter INSTANCE — a single shared instance mounted on
 * BOTH `/register` and `/login` (one `authLimiter` guards both routes → one
 * shared per-IP counter). The default express-rate-limit handler sends the
 * `message` object directly as the 429 body, so the Nest 429 response is
 * byte-identical to the previous surface (`{ error, code, message }`, no
 * envelope) — proven by the 24-6 auth-parity harness. Applied in Story 24-6.
 */
const authLimiter = rateLimit(AUTH_LIMITER_CONFIG);

/** Route-level middleware: auth brute-force limiter (login/register). */
export function rateLimitAuth(req: Request, res: Response, next: NextFunction): void {
  authLimiter(req, res, next);
}

// ── mnemonics — [APPLIED] (applied in 24-8) ───────────────────────────────

/**
 * Per-method mnemonics limiters
 * (get 60/min, generate 10/min, update 30/min, delete 30/min), including the
 * same `req.userId || ipKeyGenerator(req.ip || "unknown")` key (the helper
 * avoids express-rate-limit's ERR_ERL_KEY_GEN_IPV6 warning). NOTE: the shell
 * mounts this dispatcher as path-scoped middleware in `configure-app.ts`, which
 * runs BEFORE the Nest guards, so `req.userId` is not yet attached for
 * authenticated requests and the limiter keys by IP for everyone. This is a
 * rate-limit KEY difference only (max-per-bucket is the same); the 24-8
 * mnemonics parity harness uses unique `X-Forwarded-For` IPs per request so it
 * never trips any limiter. The 429 body (default express-rate-limit handler
 * sending the `message` object directly) is byte-identical to Express — no
 * envelope, like the auth 429.
 */
export const MNEMONICS_GET_LIMITER_CONFIG: LimiterConfig = {
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  keyGenerator: (req: Request) => req.userId || ipKeyGenerator(req.ip || "unknown"),
  message: {
    error: "Too many requests. Please wait a moment before fetching more mnemonics.",
    code: "RATE_LIMIT",
  },
  standardHeaders: true,
  legacyHeaders: false,
};

/** Mnemonics POST (generate) limiter — 10 req/min per user. */
export const MNEMONICS_GENERATE_LIMITER_CONFIG: LimiterConfig = {
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  keyGenerator: (req: Request) => req.userId || ipKeyGenerator(req.ip || "unknown"),
  message: {
    error: "Too many generation requests. Please wait a moment before generating more mnemonics.",
    code: "RATE_LIMIT",
  },
  standardHeaders: true,
  legacyHeaders: false,
};

/** Mnemonics PUT (update) limiter — 30 req/min per user. */
export const MNEMONICS_UPDATE_LIMITER_CONFIG: LimiterConfig = {
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  keyGenerator: (req: Request) => req.userId || ipKeyGenerator(req.ip || "unknown"),
  message: {
    error: "Too many update requests. Please wait a moment before updating more mnemonics.",
    code: "RATE_LIMIT",
  },
  standardHeaders: true,
  legacyHeaders: false,
};

/** Mnemonics DELETE (reset) limiter — 30 req/min per user. */
export const MNEMONICS_DELETE_LIMITER_CONFIG: LimiterConfig = {
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  keyGenerator: (req: Request) => req.userId || ipKeyGenerator(req.ip || "unknown"),
  message: {
    error: "Too many reset requests. Please wait a moment before resetting more mnemonics.",
    code: "RATE_LIMIT",
  },
  standardHeaders: true,
  legacyHeaders: false,
};

const mnemonicsGetLimiter = rateLimit(MNEMONICS_GET_LIMITER_CONFIG);
const mnemonicsGenerateLimiter = rateLimit(MNEMONICS_GENERATE_LIMITER_CONFIG);
const mnemonicsUpdateLimiter = rateLimit(MNEMONICS_UPDATE_LIMITER_CONFIG);
const mnemonicsDeleteLimiter = rateLimit(MNEMONICS_DELETE_LIMITER_CONFIG);

/** Route-level middleware: per-method mnemonics limiter. */
export function rateLimitMnemonics(req: Request, res: Response, next: NextFunction): void {
  switch (req.method) {
    case "GET":
      mnemonicsGetLimiter(req, res, next);
      break;
    case "POST":
      mnemonicsGenerateLimiter(req, res, next);
      break;
    case "PUT":
      mnemonicsUpdateLimiter(req, res, next);
      break;
    case "DELETE":
      mnemonicsDeleteLimiter(req, res, next);
      break;
    default:
      next();
  }
}

// ── readers — [APPLIED] (applied in 24-12) ────────────────────────────────

/** Readers GET limiter — 60 req/min per user. */
export const READERS_GET_LIMITER_CONFIG: LimiterConfig = {
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  // `req.userId || ipKeyGenerator(req.ip || "unknown")` — the helper avoids
  // express-rate-limit's ERR_ERL_KEY_GEN_IPV6 warning (same as the mnemonics
  // configs; the bare `req.ip` form is rejected by the library for IPv6 —
  // behavior is identical for the parity gate).
  keyGenerator: (req: Request) => req.userId || ipKeyGenerator(req.ip || "unknown"),
  message: {
    error: "Too many requests. Please wait a moment.",
    code: "RATE_LIMIT",
  },
  standardHeaders: true,
  legacyHeaders: false,
};

/** Readers guest GET limiter — 20 req/min per IP. */
export const READERS_GUEST_GET_LIMITER_CONFIG: LimiterConfig = {
  windowMs: 60 * 1000, // 1 minute
  max: 20,
  keyGenerator: (req: Request) => ipKeyGenerator(req.ip || "unknown"),
  message: {
    error: "Too many requests. Please wait a moment.",
    code: "RATE_LIMIT",
  },
  standardHeaders: true,
  legacyHeaders: false,
};

const readersGetLimiter = rateLimit(READERS_GET_LIMITER_CONFIG);
const readersGuestGetLimiter = rateLimit(READERS_GUEST_GET_LIMITER_CONFIG);

/**
 * Route-level middleware: applies the readers GET limiters ONLY to the two
 * passage GET routes (`GET /v1/readers/passages` + `GET /v1/readers/passages/:id`)
 * — the audio POST / generate / sessions / bookmarks routes carry NO
 * express-rate-limit. Mounted path-scoped on `/api/v1/readers/passages` in
 * `configure-app.ts`; the GET-only method check keeps the audio POST
 * (`/passages/:id/audio`) un-limited, exactly like the previous surface.
 *
 * `identifyForRateLimit` runs first, so a signed-in reader gets the signed-in limit.
 */
export function rateLimitReadersByAuth(req: Request, res: Response, next: NextFunction): void {
  if (req.method !== "GET") {
    next();
    return;
  }
  if (req.userId) {
    readersGetLimiter(req, res, next);
  } else {
    readersGuestGetLimiter(req, res, next);
  }
}

/**
 * Readers POST /generate carries NO express-rate-limit: the daily AI gate is
 * the shared `IAIQuota.consume` (Epic 34 / Story 34-6) and the 5-passage
 * storage cap is enforced by `ReadersService.checkStorageLimit`. The readers
 * GET limiters above apply only to the two passage GET routes.
 */

// ── quiz feedback — [APPLIED] (applied in 24-13) ──────────────────────────

/**
 * AI-feedback limiter — 10 req/min per IP (the inline `feedbackLimiter`,
 * including the default IP key + `message` body `{ error, code }`). Mounted
 * path-scoped on `/api/v1/quiz/feedback` in `configure-app.ts`. The 429 body
 * (default express-rate-limit handler sending
 * the `message` object directly) is byte-identical to Express — no envelope.
 */
export const QUIZ_FEEDBACK_LIMITER_CONFIG: LimiterConfig = {
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  message: {
    error: "Too many feedback requests.",
    code: "RATE_LIMIT",
  },
  standardHeaders: true,
  legacyHeaders: false,
};

const quizFeedbackLimiter = rateLimit(QUIZ_FEEDBACK_LIMITER_CONFIG);

/** Route-level middleware: quiz AI-feedback limiter (10/min per IP). */
export function rateLimitQuizFeedback(req: Request, res: Response, next: NextFunction): void {
  quizFeedbackLimiter(req, res, next);
}

// ── assistant feedback — [APPLIED] (Epic 42 / Story 42-6) ─────────────────

/**
 * Assistant feedback limiter — 10 req/min per IP. Mounted path-scoped on
 * `/api/v1/assistant/feedback` in `configure-app.ts`, the same shape and key as the quiz
 * feedback limiter. The route is authenticated, but the limiter runs before the Nest guards
 * attach `req.userId`, so it keys by IP. The 429 body is the `message` object as `{ error, code }`.
 */
export const ASSISTANT_FEEDBACK_LIMITER_CONFIG: LimiterConfig = {
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  message: {
    error: "Too many feedback requests.",
    code: "RATE_LIMIT",
  },
  standardHeaders: true,
  legacyHeaders: false,
};

const assistantFeedbackLimiter = rateLimit(ASSISTANT_FEEDBACK_LIMITER_CONFIG);

/** Route-level middleware: assistant feedback limiter (10/min per IP). */
export function rateLimitAssistantFeedback(req: Request, res: Response, next: NextFunction): void {
  assistantFeedbackLimiter(req, res, next);
}

// ── client errors — [APPLIED] (Story 33-8) ────────────────────────────────

/**
 * Public client-error capture limiter — 30 req/min per IP (Epic 33 /
 * Story 33-8). Mounted path-scoped on `/api/v1/client-errors` in
 * `configure-app.ts`; the endpoint is public (no auth), so the default
 * per-IP key bounds floods. The 429 body (default express-rate-limit handler
 * sending the `message` object directly) is `{ error, code }`.
 */
export const CLIENT_ERRORS_LIMITER_CONFIG: LimiterConfig = {
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  message: {
    error: "Too many client error reports.",
    code: "RATE_LIMIT",
  },
  standardHeaders: true,
  legacyHeaders: false,
};

const clientErrorsLimiter = rateLimit(CLIENT_ERRORS_LIMITER_CONFIG);

/** Route-level middleware: client-error capture limiter (30/min per IP). */
export function rateLimitClientErrors(req: Request, res: Response, next: NextFunction): void {
  clientErrorsLimiter(req, res, next);
}

// ── exam prep — [APPLIED] (Epic 46 carry-forward) ─────────────────────────

/**
 * Exam-prep limiter — 20 req/min per IP. One shared instance (one counter per IP) is mounted
 * path-scoped in `configure-app.ts` on the four POST routes: `/v1/exam-prep/mocks/start`,
 * `mocks/submit`, `predictions` and `summaries`. These are public (optional auth) and read the
 * full authored pool or call the model, so they are bounded by IP. `GET /v1/exam-prep/attempts`
 * is authenticated and is not mounted. The 429 body is `{ error, code }`.
 */
export const EXAM_PREP_LIMITER_MAX = 20;

export const EXAM_PREP_LIMITER_CONFIG: LimiterConfig = {
  windowMs: 60 * 1000, // 1 minute
  max: EXAM_PREP_LIMITER_MAX,
  message: {
    error: "Too many exam prep requests.",
    code: "RATE_LIMIT",
  },
  standardHeaders: true,
  legacyHeaders: false,
};

/** Path-scoped mounts for the exam-prep limiter; `attempts` is deliberately absent. */
export const EXAM_PREP_LIMITED_PATHS = [
  "/api/v1/exam-prep/mocks/start",
  "/api/v1/exam-prep/mocks/submit",
  "/api/v1/exam-prep/predictions",
  "/api/v1/exam-prep/summaries",
] as const;

const examPrepLimiter = rateLimit(EXAM_PREP_LIMITER_CONFIG);

/** Route-level middleware: exam-prep limiter (20/min per IP). */
export function rateLimitExamPrep(req: Request, res: Response, next: NextFunction): void {
  examPrepLimiter(req, res, next);
}

// ── test — [TEST] (parity harness seeded 429 route) ───────────────────────

/**
 * Low-limit limiter for the harness's seeded 429 route. The custom `handler`
 * calls `next(err)` so the rate-limit error flows through the global
 * ExceptionFilter and the response carries the exact `{ code, message,
 * requestId }` envelope (proving 429 envelope parity on the shell).
 */
export const TEST_LIMITER_CONFIG: LimiterConfig = {
  windowMs: 60 * 1000, // 1 minute
  max: 2,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response, next: NextFunction) => {
    const error = new Error("Too many requests. Please wait a moment.") as Error & {
      code?: string;
      status?: number;
    };
    error.code = "RATE_LIMIT";
    error.status = 429;
    next(error);
  },
};

/**
 * Twin of `TEST_LIMITER_CONFIG` with the DEFAULT handler — mirrors how the
 * real Express per-route limiters render a 429 (message sent directly, no
 * envelope). Used by the harness to prove the same express-rate-limit config
 * yields the same 429 status on an equivalent Express mount.
 */
export const TEST_EXPRESS_LIMITER_CONFIG: LimiterConfig = {
  windowMs: 60 * 1000, // 1 minute
  max: 2,
  message: {
    error: "Too many requests. Please wait a moment.",
    code: "RATE_LIMIT",
  },
  standardHeaders: true,
  legacyHeaders: false,
};
