/**
 * @file apps/backend/tests/integration/nest/ver03-rate-limit.test.ts
 * @description Epic 48 / Story 48-10 (VER-03): the API rate-limit check on the real NestJS shell, in
 *   process. It boots the real `AppModule` with the production `configureNestShellApp` mounts, so the
 *   path-scoped `express-rate-limit` middleware from `src/nest/rate-limit.config.ts` is the one that
 *   answers. The budget is read from `CLIENT_ERRORS_LIMITER_CONFIG` (30 requests per minute per client
 *   IP, the public, unauthenticated `POST /api/v1/client-errors` route), so the test follows the
 *   configured number rather than a copied one.
 *
 *   Asserted:
 *   - every request under the budget is accepted (202, `{ accepted: true }`);
 *   - the first request past the budget is refused with 429 and the limiter's message body;
 *   - the budget is per client IP: a different IP is still accepted in the same window.
 *
 *   Not claimed: the limiter behind Railway's edge, a distributed (multi-instance) counter, or load. The
 *   counter is in process memory; this is a single-process check. The load-test harness
 *   (`apps/backend/scripts/loadTest.yml`) is inert and is not run here.
 *
 *   External clients (GCS, Google TTS, Gemini) are module-mocked, so no network call is made. The
 *   client-errors route only logs, so the test writes no database row.
 *
 *   Run: cd apps/backend && npm run test:integration
 */
import "reflect-metadata";
import type { Server } from "node:http";
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import type { INestApplication } from "@nestjs/common";

// ── External-client mocks, hoisted above every module under test (no network) ──

const { MockGCSClient, MockGoogleTTSClient, MockGeminiService } = vi.hoisted(() => {
  const SIGNED_URL =
    "https://storage.googleapis.com/pinyin-pal-data/tts/stub.mp3?X-Goog-Signature=stub&X-Goog-Expires=3600";
  class MockGCSClient {
    fileExists = vi.fn(async () => true);
    uploadFile = vi.fn(async () => {});
    getSignedUrl = vi.fn(async () => SIGNED_URL);
    getPublicUrl = vi.fn((path: string) => `https://storage.googleapis.com/${path}`);
  }
  class MockGoogleTTSClient {
    synthesizeSpeech = vi.fn(async () => Buffer.from("stub-mp3"));
    healthCheck = vi.fn(async () => true);
  }
  class MockGeminiService {
    constructor(_client?: unknown) {}
    healthCheck = vi.fn(async () => true);
    generateText = vi.fn(async () => "stub");
  }
  return { MockGCSClient, MockGoogleTTSClient, MockGeminiService };
});

vi.mock("../../../src/shared/infrastructure/external/GCSClient.js", () => ({
  GCSClient: MockGCSClient,
}));
vi.mock("../../../src/shared/infrastructure/external/GoogleTTSClient.js", () => ({
  GoogleTTSClient: MockGoogleTTSClient,
}));
vi.mock("../../../src/shared/infrastructure/external/GeminiService.js", () => ({
  GeminiService: MockGeminiService,
  DEFAULT_FALLBACK: "We couldn't generate a response right now. Please try again later.",
}));

// ── Hermetic env, set before any module that boots a listener is evaluated ──
process.env.PORT = "0";
process.env.REDIS_URL = process.env.REDIS_URL ?? ""; // no-op cache
process.env.HEALTH_PROBE_EXTERNAL_ENABLED = "false"; // no boot-time external probe

const { NestFactory } = await import("@nestjs/core");
const { AppModule } = await import("../../../src/nest/app.module.js");
const { configureNestShellApp } = await import("../../../src/nest/configure-app.js");
const { mountExpressErrorBridge } = await import("../../../src/nest/exception.filter.js");
const { CLIENT_ERRORS_LIMITER_CONFIG } = await import("../../../src/nest/rate-limit.config.js");

const CLIENT_ERRORS_PATH = "/api/v1/client-errors";
const BURST_IP = "10.48.10.1";
const OTHER_IP = "10.48.10.2";
const PAYLOAD = { name: "TypeError", message: "stub failure", route: "/learn", source: "error" };

if (typeof CLIENT_ERRORS_LIMITER_CONFIG.max !== "number") {
  throw new Error(
    "Failed to read client-errors rate limit budget: the limiter max is not a fixed number",
  );
}
const BUDGET: number = CLIENT_ERRORS_LIMITER_CONFIG.max;
const LIMITER_BODY = {
  error: "Too many client error reports.",
  code: "RATE_LIMIT",
};

describe("VER-03 API rate limit, real Nest shell (in process)", () => {
  let nestApp: INestApplication | undefined;
  let server: Server;

  beforeAll(async () => {
    nestApp = await NestFactory.create(AppModule, {
      logger: false,
      bufferLogs: false,
      bodyParser: false,
    });
    configureNestShellApp(nestApp);
    mountExpressErrorBridge(nestApp);
    await nestApp.init();
    server = nestApp.getHttpServer() as Server;
  });

  afterAll(async () => {
    await nestApp?.close();
  });

  it("uses a positive integer budget from the configured limiter", () => {
    expect(Number.isInteger(BUDGET)).toBe(true);
    expect(BUDGET).toBeGreaterThan(0);
    console.log(`VER-03 rate limit: configured budget ${BUDGET} requests per window per client IP`);
  });

  it("accepts every request under the configured budget", async () => {
    let accepted = 0;
    for (let attempt = 1; attempt <= BUDGET; attempt += 1) {
      const res = await request(server)
        .post(CLIENT_ERRORS_PATH)
        .set("X-Forwarded-For", BURST_IP)
        .send(PAYLOAD);
      expect(res.status).toBe(202);
      expect(res.body).toEqual({ accepted: true, requestId: expect.any(String) });
      accepted += 1;
    }
    console.log(`VER-03 rate limit: accepted under budget ${accepted} of ${BUDGET}`);
    expect(accepted).toBe(BUDGET);
  });

  it("refuses the first request past the budget with 429 and the limiter body", async () => {
    const res = await request(server)
      .post(CLIENT_ERRORS_PATH)
      .set("X-Forwarded-For", BURST_IP)
      .send(PAYLOAD);
    console.log(
      `VER-03 rate limit: request ${BUDGET + 1} from the same IP -> status ${res.status}, body ${JSON.stringify(res.body)}`,
    );
    expect(res.status).toBe(429);
    expect(res.body).toEqual(LIMITER_BODY);
  });

  it("keeps the budget per client IP: another IP is still accepted in the same window", async () => {
    const res = await request(server)
      .post(CLIENT_ERRORS_PATH)
      .set("X-Forwarded-For", OTHER_IP)
      .send(PAYLOAD);
    expect(res.status).toBe(202);
  });
});
