/**
 * Unit tests for the access-log middleware (Epic 33 / Story 33-2, D5/D6):
 * log line shape + fields, path exclusions, duration/status, requestId from
 * ALS/req.requestId, metrics recording and the ACCESS_LOG_ENABLED kill-switch.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { MockInstance } from "vitest";
import { EventEmitter } from "node:events";
import express from "express";
import type { Request, Response } from "express";
import request from "supertest";
import { accessLogMiddleware, isExcludedPath } from "../access-log.middleware.js";
import { requestIdMiddleware } from "../request-id.middleware.js";
import { metricsRegistry } from "../../shared/observability/metrics-registry.js";
import { runWithRequestId } from "../../shared/observability/request-context.js";

type JsonRecord = Record<string, any>;

function writtenLines(spy: MockInstance): string[] {
  return spy.mock.calls.map((call) => String(call[0]));
}

function accessLogRecords(spy: MockInstance): JsonRecord[] {
  return writtenLines(spy)
    .map((line) => {
      try {
        return JSON.parse(line) as JsonRecord;
      } catch {
        return null;
      }
    })
    .filter((record): record is JsonRecord => record !== null && record.service === "AccessLog");
}

function buildApp(): express.Express {
  const app = express();
  app.use(requestIdMiddleware);
  app.use(accessLogMiddleware);
  return app;
}

const EXCLUDED_PATHS = [
  "/api/v1/live",
  "/api/v1/ready",
  "/api/v1/health",
  "/api-docs",
  "/api-docs.json",
  "/api-docs/",
  "/favicon.ico",
];

describe("access-log middleware (Story 33-2)", () => {
  let stdoutSpy: MockInstance;

  beforeEach(() => {
    metricsRegistry.reset();
    stdoutSpy = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    metricsRegistry.reset();
  });

  it("emits one structured http_request line with method/path/status/durationMs/requestId", async () => {
    const app = buildApp();
    app.get("/api/v1/words/list", (_req, res) => {
      res.status(200).json({ ok: true });
    });

    const res = await request(app)
      .get("/api/v1/words/list")
      .set("X-Request-Id", "rid-access-1234")
      .set("Authorization", "Bearer super-secret-token")
      .set("Cookie", "session=cookie-secret");

    expect(res.status).toBe(200);
    expect(res.headers["x-request-id"]).toBe("rid-access-1234");

    const records = accessLogRecords(stdoutSpy);
    expect(records).toHaveLength(1);
    const [record] = records;
    expect(record).toEqual({
      timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/),
      level: "info",
      service: "AccessLog",
      message: "HTTP request completed",
      requestId: "rid-access-1234",
      event: "http_request",
      context: {
        method: "GET",
        path: "/api/v1/words/list",
        status: 200,
        durationMs: expect.any(Number),
      },
    });
    expect(Object.keys(record.context)).toEqual(["method", "path", "status", "durationMs"]);
    expect(record.context.durationMs).toBeGreaterThanOrEqual(0);

    // No headers, cookies or tokens leak into the log line.
    const rawLine = writtenLines(stdoutSpy).find((line) => line.includes("AccessLog")) ?? "";
    expect(rawLine).not.toContain("super-secret-token");
    expect(rawLine).not.toContain("cookie-secret");
  });

  it("logs req.path only — never the query string", async () => {
    const app = buildApp();
    app.get("/api/v1/words", (_req, res) => {
      res.status(200).json({ ok: true });
    });

    const res = await request(app).get("/api/v1/words?q=secret-query&token=abc123");

    expect(res.status).toBe(200);
    const [record] = accessLogRecords(stdoutSpy);
    expect(record.context.path).toBe("/api/v1/words");
    const rawLine = writtenLines(stdoutSpy).find((line) => line.includes("AccessLog")) ?? "";
    expect(rawLine).not.toContain("secret-query");
    expect(rawLine).not.toContain("token=abc123");
  });

  it("records the response status and measures duration until finish", async () => {
    const app = buildApp();
    app.get("/slow", (_req, res) => {
      setTimeout(() => {
        res.status(201).json({ ok: true });
      }, 30);
    });
    app.get("/boom", (_req, res) => {
      res.status(500).json({ error: "boom" });
    });

    const slowRes = await request(app).get("/slow");
    expect(slowRes.status).toBe(201);
    const boomRes = await request(app).get("/boom");
    expect(boomRes.status).toBe(500);

    const [slowRecord, boomRecord] = accessLogRecords(stdoutSpy);
    expect(slowRecord.context.status).toBe(201);
    expect(slowRecord.context.durationMs).toBeGreaterThanOrEqual(20);
    expect(boomRecord.context.status).toBe(500);
  });

  it("logs and records a 429 produced by a downstream limiter", async () => {
    const app = buildApp();
    app.use("/limited", (_req, res) => {
      res.status(429).json({ error: "Too many requests", code: "RATE_LIMIT" });
    });
    app.get("/limited/route", (_req, res) => {
      res.status(200).json({ ok: true });
    });

    const res = await request(app).get("/limited/route");

    expect(res.status).toBe(429);
    const [record] = accessLogRecords(stdoutSpy);
    expect(record.context).toMatchObject({ method: "GET", path: "/limited/route", status: 429 });
    const snap = metricsRegistry.snapshot();
    expect(snap.requests.total).toBe(1);
    expect(snap.requests.byStatusClass["4xx"]).toBe(1);
  });

  it("excludes probe, docs and favicon paths from both the log and the metrics", async () => {
    const app = buildApp();
    for (const path of EXCLUDED_PATHS) {
      app.get(path, (_req, res) => {
        res.status(200).json({ ok: true });
      });
    }

    for (const path of EXCLUDED_PATHS) {
      const res = await request(app).get(path);
      expect(res.status).toBe(200);
    }

    expect(accessLogRecords(stdoutSpy)).toHaveLength(0);
    expect(metricsRegistry.snapshot().requests.total).toBe(0);
  });

  it("exclusion is exact for health paths — a near-miss path is still logged", async () => {
    expect(isExcludedPath("/api/v1/live")).toBe(true);
    expect(isExcludedPath("/api/v1/ready")).toBe(true);
    expect(isExcludedPath("/api/v1/health")).toBe(true);
    expect(isExcludedPath("/api-docs")).toBe(true);
    expect(isExcludedPath("/api-docs.json")).toBe(true);
    expect(isExcludedPath("/api-docs/swagger-ui.css")).toBe(true);
    expect(isExcludedPath("/favicon.ico")).toBe(true);
    expect(isExcludedPath("/api/v1/healthz")).toBe(false);
    expect(isExcludedPath("/api/v1/words")).toBe(false);

    const app = buildApp();
    app.get("/api/v1/healthz", (_req, res) => {
      res.status(200).json({ ok: true });
    });

    await request(app).get("/api/v1/healthz");

    expect(accessLogRecords(stdoutSpy)).toHaveLength(1);
    expect(metricsRegistry.snapshot().requests.total).toBe(1);
  });

  it("records request metrics for non-excluded requests", async () => {
    const app = buildApp();
    app.get("/api/v1/words", (_req, res) => {
      res.status(200).json({ ok: true });
    });
    app.post("/api/v1/words", (_req, res) => {
      res.status(500).json({ error: "boom" });
    });

    await request(app).get("/api/v1/words");
    await request(app).post("/api/v1/words");

    const snap = metricsRegistry.snapshot();
    expect(snap.requests.total).toBe(2);
    expect(snap.requests.byStatusClass).toEqual({
      "2xx": 1,
      "3xx": 0,
      "4xx": 0,
      "5xx": 1,
    });
    expect(snap.requests.byMethod).toEqual({ GET: 1, POST: 1 });
    expect(snap.latencyMs.count).toBe(2);
    expect(snap.requests.ratePerMinute).toBe(2);
    expect(snap.requests.errorRate).toBeCloseTo(0.5);
  });

  it("does not sample — every non-excluded request logs one line", async () => {
    const app = buildApp();
    app.get("/api/v1/words", (_req, res) => {
      res.status(200).json({ ok: true });
    });

    await request(app).get("/api/v1/words");
    await request(app).get("/api/v1/words");
    await request(app).get("/api/v1/words");

    expect(accessLogRecords(stdoutSpy)).toHaveLength(3);
    expect(metricsRegistry.snapshot().requests.total).toBe(3);
  });

  it("lifts the ALS requestId when req.requestId is absent", () => {
    const res = new EventEmitter() as unknown as Response;
    (res as unknown as { statusCode: number }).statusCode = 200;
    const req = { method: "GET", path: "/api/v1/als" } as unknown as Request;
    let nextCalled = false;

    runWithRequestId("als-request-1234", () => {
      accessLogMiddleware(req, res, () => {
        nextCalled = true;
      });
      res.emit("finish");
    });

    expect(nextCalled).toBe(true);
    const [record] = accessLogRecords(stdoutSpy);
    expect(record.requestId).toBe("als-request-1234");
    expect(record.context).toMatchObject({ method: "GET", path: "/api/v1/als", status: 200 });
  });

  it("ACCESS_LOG_ENABLED=false suppresses the log line but still records metrics", async () => {
    const original = process.env.ACCESS_LOG_ENABLED;
    process.env.ACCESS_LOG_ENABLED = "false";
    vi.resetModules();
    try {
      const [
        { accessLogMiddleware: disabledAccessLog },
        { requestIdMiddleware: disabledRequestId },
        { metricsRegistry: registry },
      ] = await Promise.all([
        import("../access-log.middleware.js"),
        import("../request-id.middleware.js"),
        import("../../shared/observability/metrics-registry.js"),
      ]);

      stdoutSpy.mockClear();

      const app = express();
      app.use(disabledRequestId);
      app.use(disabledAccessLog);
      app.get("/api/v1/words", (_req, res) => {
        res.status(200).json({ ok: true });
      });

      const res = await request(app).get("/api/v1/words");
      expect(res.status).toBe(200);

      expect(accessLogRecords(stdoutSpy)).toHaveLength(0);
      const snap = registry.snapshot();
      expect(snap.requests.total).toBe(1);
      expect(snap.requests.byStatusClass["2xx"]).toBe(1);
    } finally {
      if (original === undefined) {
        delete process.env.ACCESS_LOG_ENABLED;
      } else {
        process.env.ACCESS_LOG_ENABLED = original;
      }
      vi.resetModules();
    }
  });
});
