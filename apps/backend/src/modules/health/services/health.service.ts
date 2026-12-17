/**
 * @file apps/backend/src/modules/health/services/health.service.ts
 * @description Live dependency checks for the readiness probe
 * (Epic 33 / Story 33-3, decisions D9–D10).
 *
 * Three checks run in parallel, each with a 2 s timeout:
 *   - `redis`    — raw ioredis `ping()` via `RedisClient.getClient()`. A null
 *                  client (no REDIS_URL configured) is a cache-disabled config
 *                  state and counts as `ok: true`.
 *   - `database` — Prisma `SELECT 1`, wrapped in a timeout race so a hung DB
 *                  cannot hang `/ready`.
 *   - `ttsCache` — GCS TTS-cache path metadata probe
 *                  (`gcsClient.fileExists("audio/.health-probe")`). A resolved
 *                  `false` means the bucket is reachable (object absent);
 *                  a throw/timeout means down. This is a metadata read — it
 *                  never calls the TTS vendor (`listVoices` is not used).
 *
 * Each check returns `{ ok, latencyMs }` and never throws; failures are
 * reported in the result so the controller can emit the 503 `/ready` body.
 * All dependencies are constructor-injected (structural interfaces) so unit
 * tests can mock Redis, Prisma and GCS with no real connections.
 */

/** Per-check timeout budget in milliseconds (D9). */
export const HEALTH_CHECK_TIMEOUT_MS = 2_000;

/** GCS object probed to confirm the TTS-cache bucket/path is reachable. */
export const TTS_CACHE_PROBE_PATH = "audio/.health-probe";

export interface HealthCheckResult {
  ok: boolean;
  latencyMs: number;
}

export interface ReadinessChecks {
  redis: HealthCheckResult;
  database: HealthCheckResult;
  ttsCache: HealthCheckResult;
}

export interface ReadinessResult {
  ok: boolean;
  checks: ReadinessChecks;
}

/** Minimal structural Redis contract (raw ioredis client ping). */
export interface RedisHealthClient {
  getClient(): { ping(): Promise<unknown> } | null;
}

/** Minimal structural Prisma contract (`$queryRaw` tagged template). */
export interface PrismaHealthClient {
  $queryRaw(strings: TemplateStringsArray, ...values: unknown[]): Promise<unknown>;
}

/** Minimal structural GCS contract (metadata/exists read only). */
export interface GcsHealthClient {
  fileExists(filePath: string, bucket?: string): Promise<boolean>;
}

/** Race `operation` against a rejection timer, always clearing the timer. */
function withTimeout<T>(operation: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), timeoutMs);
  });
  return Promise.race([operation, timeout]).finally(() => {
    if (timer !== undefined) clearTimeout(timer);
  });
}

/** Measure one check; any throw/timeout resolves to `{ ok: false, latencyMs }`. */
async function measure(operation: () => Promise<unknown>): Promise<HealthCheckResult> {
  const startedAt = Date.now();
  try {
    await operation();
    return { ok: true, latencyMs: Math.max(0, Date.now() - startedAt) };
  } catch {
    return { ok: false, latencyMs: Math.max(0, Date.now() - startedAt) };
  }
}

export class HealthService {
  constructor(
    private readonly redisClient: RedisHealthClient,
    private readonly prisma: PrismaHealthClient,
    private readonly gcsClient: GcsHealthClient,
  ) {}

  /** Redis ping — a null client (cache disabled) counts as ok. */
  async checkRedis(): Promise<HealthCheckResult> {
    return measure(async () => {
      const rawClient = this.redisClient.getClient();
      if (!rawClient) return;
      await withTimeout(
        Promise.resolve(rawClient.ping()),
        HEALTH_CHECK_TIMEOUT_MS,
        "Redis health check timed out",
      );
    });
  }

  /** Database `SELECT 1` — timeout-raced so a hung DB cannot hang `/ready`. */
  async checkDatabase(): Promise<HealthCheckResult> {
    return measure(() =>
      withTimeout(
        this.prisma.$queryRaw`SELECT 1`,
        HEALTH_CHECK_TIMEOUT_MS,
        "Database health check timed out",
      ),
    );
  }

  /** GCS TTS-cache path reachable probe — metadata read, not a TTS call. */
  async checkTtsCache(): Promise<HealthCheckResult> {
    return measure(() =>
      withTimeout(
        this.gcsClient.fileExists(TTS_CACHE_PROBE_PATH),
        HEALTH_CHECK_TIMEOUT_MS,
        "TTS cache health check timed out",
      ),
    );
  }

  /** Run all three readiness checks in parallel. */
  async checkReadiness(): Promise<ReadinessResult> {
    const [redis, database, ttsCache] = await Promise.all([
      this.checkRedis(),
      this.checkDatabase(),
      this.checkTtsCache(),
    ]);
    const checks: ReadinessChecks = { redis, database, ttsCache };
    return { ok: redis.ok && database.ok && ttsCache.ok, checks };
  }
}
