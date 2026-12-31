/**
 * @file apps/backend/src/shared/config/index.ts
 * @description Centralized configuration — maps environment variables to typed config.
 *
 * Infrastructure (see infra/README.md and docs/guides/operations/secret-inventory.md):
 *   Neon      → DATABASE_URL              (serverless PostgreSQL)
 *   Upstash   → REDIS_URL                 (Redis cache, TLS via rediss://)
 *   GCP       → GCS_BUCKET_NAME           (content & audio storage)
 *            → GCS_SERVICE_ACCOUNT_JSON       (SA: gcs-storage-service — crucial)
 *            → GEMINI_API_KEY (authorization key bound to gemini-service), or else
 *              GEMINI_API_CREDENTIALS_RAW (SA: gemini-service)
 *            → TTS_SERVICE_ACCOUNT_JSON (SA: tts-service)
 *   Railway   → PORT, NODE_ENV
 *   per env   → APP_ORIGIN, APP_ENV     (CORS allowlist, token env claim)
 */

import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { createLogger } from "../utils/logger.js";
import { parseLogLevel } from "../observability/log-level.js";

const log = createLogger("Config");

// ── Bootstrap ──────────────────────────────────────────────────────────────

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env.local in development only. Production env vars are injected by Railway.
// Under Vitest, `tests/setup.ts` alone decides whether the file loads (integration runs only).
// `quiet: true` stops dotenv's "injected env" banner, which it prints to stdout.
// The load line is debug-level: the logger writes info to stdout, and scripts such
// as scripts/verify/query.ts must keep stdout to their own output.
if (process.env.NODE_ENV !== "production" && !process.env.VITEST) {
  const envFile = path.resolve(__dirname, "..", "..", "..", "..", "..", ".env.local");
  // .env.db.local (npm run db:local) goes first: dotenv keeps the first value it sees.
  dotenv.config({ path: path.resolve(path.dirname(envFile), ".env.db.local"), quiet: true });
  dotenv.config({ path: envFile, quiet: true });
  log.debug("Loaded .env.local", { path: envFile });
}

// ── Helpers ────────────────────────────────────────────────────────────────

/** Parse a single-line JSON environment variable. Returns null if not set or invalid. */
function jsonEnv(name: string): Record<string, unknown> | null {
  const raw = process.env[name];
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (cause) {
    log.warn(
      `Invalid JSON in ${name} — treating as unset. ${cause instanceof Error ? cause.message : String(cause)}`,
    );
    return null;
  }
}

const ACTIVITY_EVENT_TTL_MONTHS_DEFAULT = 24;
const ACTIVITY_EVENT_TTL_MONTHS_MIN = 12;
const ACTIVITY_EVENT_TTL_MONTHS_MAX = 24;

/**
 * Parse `ACTIVITY_EVENT_TTL_MONTHS` (Epic 32 / Story 32-4).
 * Unset/empty → default 24 (silent). Anything else must be an integer in
 * [12, 24]; invalid or out-of-range values fall back to 24 and warn.
 */
function parseActivityTtlMonths(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") return ACTIVITY_EVENT_TTL_MONTHS_DEFAULT;
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) {
    log.warn(
      `Invalid ACTIVITY_EVENT_TTL_MONTHS="${raw}" — expected integer ${ACTIVITY_EVENT_TTL_MONTHS_MIN}–${ACTIVITY_EVENT_TTL_MONTHS_MAX}, falling back to ${ACTIVITY_EVENT_TTL_MONTHS_DEFAULT}`,
    );
    return ACTIVITY_EVENT_TTL_MONTHS_DEFAULT;
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (
    !Number.isInteger(parsed) ||
    parsed < ACTIVITY_EVENT_TTL_MONTHS_MIN ||
    parsed > ACTIVITY_EVENT_TTL_MONTHS_MAX
  ) {
    log.warn(
      `Invalid ACTIVITY_EVENT_TTL_MONTHS="${raw}" — expected integer ${ACTIVITY_EVENT_TTL_MONTHS_MIN}–${ACTIVITY_EVENT_TTL_MONTHS_MAX}, falling back to ${ACTIVITY_EVENT_TTL_MONTHS_DEFAULT}`,
    );
    return ACTIVITY_EVENT_TTL_MONTHS_DEFAULT;
  }
  return parsed;
}

/**
 * Parse `ACCESS_LOG_ENABLED` (Epic 33 / Story 33-2).
 * Unset/empty → true. Any value other than `"false"` (case-insensitive,
 * trimmed) keeps the access log enabled; `"false"` disables the log line only
 * — request metrics still record.
 */
function parseAccessLogEnabled(raw: string | undefined): boolean {
  if (raw === undefined) return true;
  return raw.trim().toLowerCase() !== "false";
}

const GEMINI_CHECK_INTERVAL_MS_DEFAULT = 900_000;
const GEMINI_CHECK_INTERVAL_MS_MIN = 60_000;

/**
 * Parse `GEMINI_CHECK_INTERVAL_MS` (Epic 33 / Story 33-3).
 * Unset/empty → default 900000 (15 min). Non-integer → default + warn.
 * Any integer below 60000 is clamped to 60000.
 */
function parseGeminiCheckIntervalMs(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") return GEMINI_CHECK_INTERVAL_MS_DEFAULT;
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) {
    log.warn(
      `Invalid GEMINI_CHECK_INTERVAL_MS="${raw}" — expected integer milliseconds, falling back to ${GEMINI_CHECK_INTERVAL_MS_DEFAULT}`,
    );
    return GEMINI_CHECK_INTERVAL_MS_DEFAULT;
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed)) return GEMINI_CHECK_INTERVAL_MS_DEFAULT;
  return Math.max(GEMINI_CHECK_INTERVAL_MS_MIN, parsed);
}

const AI_COST_ALERT_INTERVAL_MS_DEFAULT = 300_000;
const AI_COST_ALERT_INTERVAL_MS_MIN = 60_000;
const AI_CALL_RETENTION_INTERVAL_MS_DEFAULT = 86_400_000;
const AI_CALL_RETENTION_INTERVAL_MS_MIN = 60_000;

/**
 * Parse a millisecond interval env var with a minimum clamp (Epic 34):
 * unset/empty → default (silent); non-integer → default + warn; a valid
 * integer below the floor is clamped to the floor.
 */
function parseIntervalMsWithFloor(
  name: string,
  raw: string | undefined,
  defaultValue: number,
  min: number,
): number {
  if (raw === undefined || raw.trim() === "") return defaultValue;
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) {
    log.warn(
      `Invalid ${name}="${raw}" — expected integer milliseconds, falling back to ${defaultValue}`,
    );
    return defaultValue;
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed)) return defaultValue;
  return Math.max(min, parsed);
}

/**
 * Parse `METRICS_TOKEN` (Epic 33 / Story 33-4).
 * Unset/empty/whitespace → null (the `/metrics` surface stays dark — 404 —
 * and there is NO default secret, security.md §2). The token is never logged.
 */
function parseMetricsToken(raw: string | undefined): string | null {
  if (raw === undefined) return null;
  const trimmed = raw.trim();
  return trimmed === "" ? null : trimmed;
}

const ALERT_EVAL_INTERVAL_MS_DEFAULT = 60_000;
const ALERT_EVAL_INTERVAL_MS_MIN = 1_000;
const ALERT_EVAL_INTERVAL_MS_MAX = 3_600_000;

const ALERT_ERROR_RATE_THRESHOLD_DEFAULT = 0.05;

const ALERT_ERROR_RATE_WINDOW_SECONDS_DEFAULT = 300;
const ALERT_ERROR_RATE_WINDOW_SECONDS_MIN = 60;
/** The 15-bucket one-minute ring buffer can truthfully cover at most 900 s. */
const ALERT_ERROR_RATE_WINDOW_SECONDS_MAX = 900;

const ALERT_ERROR_RATE_MIN_REQUESTS_DEFAULT = 20;
const ALERT_ERROR_RATE_MIN_REQUESTS_MIN = 1;
const ALERT_ERROR_RATE_MIN_REQUESTS_MAX = 100_000;

const ALERT_CONFIRMATIONS_DEFAULT = 2;
const ALERT_CONFIRMATIONS_MIN = 1;
const ALERT_CONFIRMATIONS_MAX = 100;

/**
 * Parse an integer `ALERT_*` environment variable (Epic 33 / Story 33-5).
 * Unset/empty → default (silent). Anything else must be an integer in
 * [min, max]; invalid or out-of-range values fall back to the default and warn.
 */
function parseAlertInteger(
  name: string,
  raw: string | undefined,
  defaultValue: number,
  min: number,
  max: number,
): number {
  if (raw === undefined || raw.trim() === "") return defaultValue;
  const trimmed = raw.trim();
  const invalid = (): number => {
    log.warn(
      `Invalid ${name}="${raw}" — expected integer ${min}–${max}, falling back to ${defaultValue}`,
    );
    return defaultValue;
  };
  if (!/^-?\d+$/.test(trimmed)) return invalid();
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) return invalid();
  return parsed;
}

/**
 * Parse `ALERT_ERROR_RATE_THRESHOLD` (Epic 33 / Story 33-5).
 * Unset/empty → default 0.05. Otherwise a finite fraction in (0, 1]; invalid
 * or out-of-range values fall back to the default and warn (a 0 threshold
 * would fire on an idle window and a fraction above 1 can never be reached).
 */
function parseAlertErrorRateThreshold(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") return ALERT_ERROR_RATE_THRESHOLD_DEFAULT;
  const trimmed = raw.trim();
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 1) {
    log.warn(
      `Invalid ALERT_ERROR_RATE_THRESHOLD="${raw}" — expected number in (0, 1], falling back to ${ALERT_ERROR_RATE_THRESHOLD_DEFAULT}`,
    );
    return ALERT_ERROR_RATE_THRESHOLD_DEFAULT;
  }
  return parsed;
}

// ── Application config ─────────────────────────────────────────────────────

export const config = {
  // ── Server (Railway) ──────────────────────────────────────────────────
  port: parseInt(process.env.PORT || "3001", 10),
  frontendUrl: process.env.APP_ORIGIN || "http://localhost:5173",
  nodeEnvironment: process.env.NODE_ENV || "development",

  // ── Database (Neon serverless PostgreSQL) ─────────────────────────────
  databaseUrl: process.env.DATABASE_URL!,

  // ── Auth ──────────────────────────────────────────────────────────────
  jwtSecret: process.env.JWT_ACCESS_SECRET!,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET!,

  // ── GCP service account credentials ───────────────────────────────────
  // Each env var is a JSON key for a dedicated SA (least privilege).
  googleTtsCredentials: jsonEnv("TTS_SERVICE_ACCOUNT_JSON"),
  geminiCredentials: jsonEnv("GEMINI_API_CREDENTIALS_RAW"),
  gcsCredentials: jsonEnv("GCS_SERVICE_ACCOUNT_JSON"),
  // Gemini authorization key (an API key bound to gemini-service). Preferred over the JSON key.
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() || undefined,

  // ── GCS (content storage — crucial) ────────────────────────────────────
  gcsBucket: process.env.GCS_BUCKET_NAME!,

  // ── Local data (dev fallback) ─────────────────────────────────────────
  localDataPath: path.resolve(__dirname, "../../../data"),

  // ── Gemini AI ─────────────────────────────────────────────────────────
  // `qualityModel` (Epic 34 / Story 34-4, env `GEMINI_QUALITY_MODEL`, default
  // `models/gemini-3.1-flash-lite`, the cheapest; the former pro default does not exist) is the routing target the `ai.routing.providers`
  // flag default resolves the `gemini-3.1-pro` provider id to.
  gemini: {
    model: process.env.GEMINI_MODEL || "models/gemini-3.1-flash-lite",
    qualityModel: process.env.GEMINI_QUALITY_MODEL || "models/gemini-3.1-flash-lite",
    endpoint: process.env.GEMINI_ENDPOINT || "https://generativelanguage.googleapis.com/v1beta",
  },

  // ── Activity event retention (Epic 32 / Story 32-4) ───────────────────
  activity: {
    eventTtlMonths: parseActivityTtlMonths(process.env.ACTIVITY_EVENT_TTL_MONTHS),
  },

  // ── AI cost governance (Epic 34 / Stories 34-10, 34-11) ───────────────
  // `AI_COST_ALERT_INTERVAL_MS` (default 300000, clamp >= 60000): the shortest gap between two AI
  // cost-alert checks. A check runs only after AI calls.
  ai: {
    costAlertIntervalMs: parseIntervalMsWithFloor(
      "AI_COST_ALERT_INTERVAL_MS",
      process.env.AI_COST_ALERT_INTERVAL_MS,
      AI_COST_ALERT_INTERVAL_MS_DEFAULT,
      AI_COST_ALERT_INTERVAL_MS_MIN,
    ),
    callRetentionIntervalMs: parseIntervalMsWithFloor(
      "AI_CALL_RETENTION_INTERVAL_MS",
      process.env.AI_CALL_RETENTION_INTERVAL_MS,
      AI_CALL_RETENTION_INTERVAL_MS_DEFAULT,
      AI_CALL_RETENTION_INTERVAL_MS_MIN,
    ),
  },

  // ── Observability (Epic 33 / Stories 33-1 … 33-5) ──────────────────────
  // Mirror of `LOG_LEVEL` (same validation as the logger, default `info`) and
  // the access-log kill-switch (default true; `"false"` disables the log line,
  // metrics still record). `METRICS_TOKEN` has no default — unset/empty keeps
  // `/api/v1/metrics` dark (404). The `alert*` block configures the in-repo
  // alert evaluator (Story 33-5): tick interval, error-rate threshold / window
  // / minimum sample, and the consecutive-failure confirmation count.
  observability: {
    logLevel: parseLogLevel(process.env.LOG_LEVEL).level,
    accessLogEnabled: parseAccessLogEnabled(process.env.ACCESS_LOG_ENABLED),
    geminiCheckIntervalMs: parseGeminiCheckIntervalMs(process.env.GEMINI_CHECK_INTERVAL_MS),
    metricsToken: parseMetricsToken(process.env.METRICS_TOKEN),
    alertEvalIntervalMs: parseAlertInteger(
      "ALERT_EVAL_INTERVAL_MS",
      process.env.ALERT_EVAL_INTERVAL_MS,
      ALERT_EVAL_INTERVAL_MS_DEFAULT,
      ALERT_EVAL_INTERVAL_MS_MIN,
      ALERT_EVAL_INTERVAL_MS_MAX,
    ),
    alertErrorRateThreshold: parseAlertErrorRateThreshold(process.env.ALERT_ERROR_RATE_THRESHOLD),
    alertErrorRateWindowSeconds: parseAlertInteger(
      "ALERT_ERROR_RATE_WINDOW_SECONDS",
      process.env.ALERT_ERROR_RATE_WINDOW_SECONDS,
      ALERT_ERROR_RATE_WINDOW_SECONDS_DEFAULT,
      ALERT_ERROR_RATE_WINDOW_SECONDS_MIN,
      ALERT_ERROR_RATE_WINDOW_SECONDS_MAX,
    ),
    alertErrorRateMinRequests: parseAlertInteger(
      "ALERT_ERROR_RATE_MIN_REQUESTS",
      process.env.ALERT_ERROR_RATE_MIN_REQUESTS,
      ALERT_ERROR_RATE_MIN_REQUESTS_DEFAULT,
      ALERT_ERROR_RATE_MIN_REQUESTS_MIN,
      ALERT_ERROR_RATE_MIN_REQUESTS_MAX,
    ),
    alertConfirmations: parseAlertInteger(
      "ALERT_CONFIRMATIONS",
      process.env.ALERT_CONFIRMATIONS,
      ALERT_CONFIRMATIONS_DEFAULT,
      ALERT_CONFIRMATIONS_MIN,
      ALERT_CONFIRMATIONS_MAX,
    ),
  },
};

// ── Redis (Upstash) ────────────────────────────────────────────────────────

type RedisConnection = {
  host: string;
  port: number;
  password?: string;
  username?: string;
  tls?: Record<string, never>;
};

function parseRedisUrl(): Partial<RedisConnection> {
  const raw = process.env.REDIS_URL;
  if (!raw) {
    log.warn("REDIS_URL not set — Redis cache unavailable");
    return {};
  }

  try {
    const url = new URL(raw);
    return {
      host: url.hostname,
      port: parseInt(url.port, 10) || 6379,
      password: url.password || undefined,
      username: url.username || undefined,
      // Upstash requires TLS (rediss:// protocol)
      tls: url.protocol === "rediss:" ? {} : undefined,
    };
  } catch (cause) {
    log.error("Invalid REDIS_URL", cause instanceof Error ? cause.message : String(cause));
    return {};
  }
}

export const redisConfig = {
  ...parseRedisUrl(),

  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: true,

  retryStrategy(times: number): number {
    const delay = Math.min(times * 1000, 10_000);
    log.info(`Redis retry ${times}, waiting ${delay}ms`);
    return delay;
  },

  connectTimeout: 10_000,
  keepAlive: 30_000,
  // Local dev can isolate its Redis keyspace via REDIS_KEY_PREFIX
  // (e.g. "mandarin:dev:"); prod leaves it unset → "mandarin:" (unchanged).
  keyPrefix: process.env.REDIS_KEY_PREFIX || "mandarin:",
};

export const cacheConfig = {
  enabled: !!process.env.REDIS_URL,
  ttl: {
    tts: parseInt(process.env.TTS_CACHE_TTL_SECONDS || "86400", 10),
  },
};

// ── Startup validation ─────────────────────────────────────────────────────

/** A service-account key is usable only with both fields. */
function hasServiceAccount(credentials: Record<string, unknown> | null): boolean {
  return Boolean(credentials?.client_email && credentials?.private_key);
}

/** Every problem found in the configuration, so one start-up reports all of them. */
function configProblems(): string[] {
  const problems: string[] = [];
  const required: [ok: boolean, label: string][] = [
    [Boolean(config.databaseUrl), "DATABASE_URL (Neon Postgres)"],
    [Boolean(config.jwtSecret), "JWT_ACCESS_SECRET"],
    [Boolean(config.jwtRefreshSecret), "JWT_REFRESH_SECRET"],
    [Boolean(config.gcsBucket), "GCS_BUCKET_NAME"],
    [
      hasServiceAccount(config.gcsCredentials),
      "GCS_SERVICE_ACCOUNT_JSON (SA: gcs-storage-service)",
    ],
    [hasServiceAccount(config.googleTtsCredentials), "TTS_SERVICE_ACCOUNT_JSON (SA: tts-service)"],
    [
      Boolean(config.geminiApiKey) || hasServiceAccount(config.geminiCredentials),
      "GEMINI_API_KEY or GEMINI_API_CREDENTIALS_RAW (SA: gemini-service)",
    ],
  ];
  // In production the localhost default would silently break the allowed origin.
  if (config.nodeEnvironment === "production") {
    required.push([Boolean(process.env.APP_ORIGIN), "APP_ORIGIN"]);
  }
  for (const [ok, label] of required) {
    if (!ok) problems.push(`${label} is required but not set or incomplete`);
  }

  if (config.databaseUrl && !/^postgres(ql)?:\/\//.test(config.databaseUrl)) {
    problems.push("DATABASE_URL must start with postgresql://");
  }
  if (config.jwtSecret && config.jwtSecret === config.jwtRefreshSecret) {
    problems.push("JWT_REFRESH_SECRET must differ from JWT_ACCESS_SECRET");
  }
  // REDIS_URL is optional, but a value that cannot be parsed is a mistake.
  if (process.env.REDIS_URL && !URL.canParse(process.env.REDIS_URL)) {
    problems.push("REDIS_URL is not a valid URL");
  }

  return problems;
}

/**
 * Validate required configuration at startup (fail-fast).
 * Throws once, listing every problem. Values are never included.
 */
export function validateConfig(): void {
  log.info("Validating configuration…");

  const problems = configProblems();
  if (problems.length > 0) {
    throw new Error(`[Config] ${problems.join("; ")}`);
  }

  log.info(`GCS:    ${config.gcsBucket} ← ${config.gcsCredentials!.client_email}`);
  log.info(`TTS:    ${config.googleTtsCredentials!.client_email}`);
  log.info(
    `Gemini: ${config.geminiApiKey ? "authorization key" : config.geminiCredentials!.client_email}`,
  );
  log.info("Configuration validated ✓");
}
