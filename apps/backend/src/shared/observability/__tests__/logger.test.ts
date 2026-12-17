/**
 * Unit tests for the structured JSON logger (Epic 33 / Story 33-1, D1–D5):
 * one JSON line per call, stdout/stderr routing, LOG_LEVEL filtering and
 * invalid-level fallback, requestId lifting (ALS + explicit context),
 * argument mapping, cache/request event lines and redaction.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { MockInstance } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ORIGINAL_LOG_LEVEL = process.env.LOG_LEVEL;
const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));

type JsonRecord = Record<string, any>;

async function loadLogger(logLevel: string | undefined) {
  vi.resetModules();
  if (logLevel === undefined) {
    delete process.env.LOG_LEVEL;
  } else {
    process.env.LOG_LEVEL = logLevel;
  }
  const loggerModule = await import("../../utils/logger.js");
  const contextModule = await import("../request-context.js");
  return {
    createLogger: loggerModule.createLogger,
    runWithRequestId: contextModule.runWithRequestId,
  };
}

function writtenLines(spy: MockInstance): string[] {
  return spy.mock.calls.map((call) => String(call[0]));
}

function parsedRecords(spy: MockInstance): JsonRecord[] {
  return writtenLines(spy).map((line) => JSON.parse(line) as JsonRecord);
}

describe("structured JSON logger (Story 33-1)", () => {
  let stdoutSpy: MockInstance;
  let stderrSpy: MockInstance;

  beforeEach(() => {
    stdoutSpy = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
    if (ORIGINAL_LOG_LEVEL === undefined) {
      delete process.env.LOG_LEVEL;
    } else {
      process.env.LOG_LEVEL = ORIGINAL_LOG_LEVEL;
    }
  });

  it("emits one JSON line with the envelope shape on stdout for info", async () => {
    const { createLogger } = await loadLogger(undefined);
    const logger = createLogger("TestService");

    logger.info("hello", { count: 2 });

    const lines = writtenLines(stdoutSpy);
    expect(lines).toHaveLength(1);
    expect(lines[0].endsWith("\n")).toBe(true);
    expect(parsedRecords(stdoutSpy)[0]).toEqual({
      timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/),
      level: "info",
      service: "TestService",
      message: "hello",
      context: { count: 2 },
    });
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it("keeps a multiline message on a single JSON line", async () => {
    const { createLogger } = await loadLogger(undefined);
    const logger = createLogger("TestService");

    logger.info("line1\nline2");

    const lines = writtenLines(stdoutSpy);
    expect(lines).toHaveLength(1);
    expect(lines[0].split("\n")).toHaveLength(2); // only the trailing newline
    expect(parsedRecords(stdoutSpy)[0].message).toBe("line1\nline2");
  });

  it("routes debug/info to stdout and warn/error to stderr", async () => {
    const { createLogger } = await loadLogger("debug");
    const logger = createLogger("TestService");

    logger.debug("d");
    logger.info("i");
    logger.warn("w");
    logger.error("e");

    expect(parsedRecords(stdoutSpy).map((r) => r.level)).toEqual(["debug", "info"]);
    expect(parsedRecords(stderrSpy).map((r) => r.level)).toEqual(["warn", "error"]);
  });

  it("defaults LOG_LEVEL to info (filters debug)", async () => {
    const { createLogger } = await loadLogger(undefined);
    const logger = createLogger("TestService");

    logger.debug("dropped");
    logger.info("kept");

    expect(parsedRecords(stdoutSpy).map((r) => r.message)).toEqual(["kept"]);
  });

  it("filters below LOG_LEVEL=warn", async () => {
    const { createLogger } = await loadLogger("warn");
    const logger = createLogger("TestService");

    logger.debug("d");
    logger.info("i");
    logger.warn("w");
    logger.error("e");

    expect(stdoutSpy).not.toHaveBeenCalled();
    expect(parsedRecords(stderrSpy).map((r) => r.level)).toEqual(["warn", "error"]);
  });

  it("filters below LOG_LEVEL=error", async () => {
    const { createLogger } = await loadLogger("error");
    const logger = createLogger("TestService");

    logger.warn("dropped");
    logger.error("kept");

    expect(parsedRecords(stderrSpy).map((r) => r.message)).toEqual(["kept"]);
  });

  it("warns once with a structured JSON record on an invalid LOG_LEVEL and falls back to info", async () => {
    const { createLogger } = await loadLogger("verbose");
    const logger = createLogger("TestService");

    const rawWarnings = writtenLines(stderrSpy);
    expect(rawWarnings).toHaveLength(1);
    expect(rawWarnings[0].endsWith("\n")).toBe(true);
    const [warning] = parsedRecords(stderrSpy);
    expect(warning).toEqual({
      timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/),
      level: "warn",
      service: "Logger",
      message: "Invalid LOG_LEVEL; falling back to info",
      context: { value: "verbose", fallback: "info" },
    });

    logger.debug("dropped");
    logger.info("kept");

    expect(parsedRecords(stdoutSpy).map((r) => r.message)).toEqual(["kept"]);
    // The fallback warning is emitted once at module load, not per call.
    expect(stderrSpy).toHaveBeenCalledTimes(1);
  });

  it("JSON-escapes a newline-containing invalid LOG_LEVEL value (no log injection)", async () => {
    const { createLogger } = await loadLogger("bad\nlevel");
    const logger = createLogger("TestService");

    const rawWarnings = writtenLines(stderrSpy);
    expect(rawWarnings).toHaveLength(1);
    expect(rawWarnings[0].split("\n")).toHaveLength(2); // only the trailing newline
    const [warning] = parsedRecords(stderrSpy);
    expect(warning.level).toBe("warn");
    expect(warning.context).toEqual({ value: "bad\nlevel", fallback: "info" });

    logger.info("kept");
    expect(parsedRecords(stdoutSpy).map((r) => r.message)).toEqual(["kept"]);
  });

  it("caps the echoed invalid LOG_LEVEL value at 64 characters", async () => {
    await loadLogger("x".repeat(200));

    const [warning] = parsedRecords(stderrSpy);
    expect(warning.level).toBe("warn");
    expect(warning.context).toEqual({ value: "x".repeat(64), fallback: "info" });
  });

  it("caches LOG_LEVEL at module load", async () => {
    const { createLogger } = await loadLogger("error");
    const logger = createLogger("TestService");

    process.env.LOG_LEVEL = "debug";
    logger.info("still filtered");

    expect(stdoutSpy).not.toHaveBeenCalled();
  });

  it("lifts the ALS requestId to the top-level requestId field", async () => {
    const { createLogger, runWithRequestId } = await loadLogger(undefined);
    const logger = createLogger("TestService");

    runWithRequestId("req-als-12345", () => {
      logger.info("in request");
    });

    const [record] = parsedRecords(stdoutSpy);
    expect(record.requestId).toBe("req-als-12345");
    expect(record.context).toEqual({});
  });

  it("lifts an explicit context.requestId when ALS is empty and removes it from context", async () => {
    const { createLogger } = await loadLogger(undefined);
    const logger = createLogger("TestService");

    logger.warn("explicit request id", { requestId: "req-explicit-1", code: "X" });

    const [record] = parsedRecords(stderrSpy);
    expect(record.requestId).toBe("req-explicit-1");
    expect(record.context).toEqual({ code: "X" });
    expect(record.context).not.toHaveProperty("requestId");
  });

  it("prefers the ALS requestId over an explicit context.requestId", async () => {
    const { createLogger, runWithRequestId } = await loadLogger(undefined);
    const logger = createLogger("TestService");

    runWithRequestId("req-als-wins-1", () => {
      logger.info("both", { requestId: "req-explicit-2", code: "C" });
    });

    const [record] = parsedRecords(stdoutSpy);
    expect(record.requestId).toBe("req-als-wins-1");
    expect(record.context).toEqual({ code: "C" });
  });

  it("maps (msg, Error) to context.error { name, message, stack (trimmed) }", async () => {
    const { createLogger } = await loadLogger(undefined);
    const logger = createLogger("TestService");
    const error = new TypeError("boom");

    logger.error("API Error", error);

    const [record] = parsedRecords(stderrSpy);
    expect(record.level).toBe("error");
    expect(record.message).toBe("API Error");
    expect(record.context.error.name).toBe("TypeError");
    expect(record.context.error.message).toBe("boom");
    expect(record.context.error.stack).toContain("TypeError: boom");
    expect(record.context.error.stack.endsWith("\n")).toBe(false);
  });

  it("merges a plain object argument into context and puts other args in context.args", async () => {
    const { createLogger } = await loadLogger(undefined);
    const logger = createLogger("TestService");

    logger.info("merged", { method: "GET", status: 200 });
    logger.info("primitive", "only-value");
    logger.info("multi", "a", 2, true);

    const records = parsedRecords(stdoutSpy);
    expect(records[0].context).toEqual({ method: "GET", status: 200 });
    expect(records[1].context).toEqual({ args: ["only-value"] });
    expect(records[2].context).toEqual({ args: ["a", 2, true] });
  });

  it("redacts sensitive keys in context", async () => {
    const { createLogger } = await loadLogger(undefined);
    const logger = createLogger("TestService");

    logger.info("login", {
      authorization: "Bearer secret",
      password: "hunter2",
      user: { email: "learner@example.com", name: "Bo" },
    });

    const [record] = parsedRecords(stdoutSpy);
    expect(record.context).toEqual({
      authorization: "[REDACTED]",
      password: "[REDACTED]",
      user: { email: "[REDACTED]", name: "Bo" },
    });
  });

  it("emits cacheHit/cacheMiss at debug with event + context.key", async () => {
    const { createLogger } = await loadLogger("debug");
    const logger = createLogger("CacheService");

    logger.cacheHit("word:字");
    logger.cacheMiss("word:好");

    const records = parsedRecords(stdoutSpy);
    expect(records[0]).toEqual({
      timestamp: expect.any(String),
      level: "debug",
      service: "CacheService",
      message: "Cache hit",
      event: "cache_hit",
      context: { key: "word:字" },
    });
    expect(records[1]).toEqual({
      timestamp: expect.any(String),
      level: "debug",
      service: "CacheService",
      message: "Cache miss",
      event: "cache_miss",
      context: { key: "word:好" },
    });
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it("filters cacheHit/cacheMiss below debug", async () => {
    const { createLogger } = await loadLogger(undefined);
    const logger = createLogger("CacheService");

    logger.cacheHit("key");
    logger.cacheMiss("key");

    expect(stdoutSpy).not.toHaveBeenCalled();
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it("maps requestReceived/requestCompleted to http_request event lines", async () => {
    const { createLogger } = await loadLogger(undefined);
    const logger = createLogger("AccessLog");

    logger.requestReceived("GET", "/api/v1/words/字");
    logger.requestCompleted("GET", "/api/v1/words/字", 42);

    const records = parsedRecords(stdoutSpy);
    expect(records[0]).toMatchObject({
      level: "info",
      message: "HTTP request received",
      event: "http_request",
      context: { method: "GET", path: "/api/v1/words/字" },
    });
    expect(records[1]).toMatchObject({
      level: "info",
      message: "HTTP request completed",
      event: "http_request",
      context: { method: "GET", path: "/api/v1/words/字", durationMs: 42 },
    });
  });

  it("event() emits an explicit machine event tag with redacted context (Story 33-3)", async () => {
    const { createLogger } = await loadLogger(undefined);
    const logger = createLogger("GeminiHealthMonitor");

    logger.event("warn", "gemini_health_check", "Gemini health check completed", {
      ok: false,
      checkedAt: "2026-12-17T00:00:00.000Z",
      token: "should-be-redacted",
    });

    const [record] = parsedRecords(stderrSpy);
    expect(record).toEqual({
      timestamp: expect.any(String),
      level: "warn",
      service: "GeminiHealthMonitor",
      message: "Gemini health check completed",
      event: "gemini_health_check",
      context: {
        ok: false,
        checkedAt: "2026-12-17T00:00:00.000Z",
        token: "[REDACTED]",
      },
    });
  });

  it("requestCompleted accepts status + requestId details (Story 33-2)", async () => {
    const { createLogger } = await loadLogger(undefined);
    const logger = createLogger("AccessLog");

    logger.requestCompleted("GET", "/api/v1/words", 42, {
      status: 200,
      requestId: "rid-access-1234",
    });

    const [record] = parsedRecords(stdoutSpy);
    expect(record).toEqual({
      timestamp: expect.any(String),
      level: "info",
      service: "AccessLog",
      message: "HTTP request completed",
      requestId: "rid-access-1234",
      event: "http_request",
      context: { method: "GET", path: "/api/v1/words", status: 200, durationMs: 42 },
    });
  });
});

describe("logger invariants (Story 33-1)", () => {
  it("logger.ts does not import shared/config (import-cycle guard)", () => {
    const source = fs.readFileSync(path.resolve(TEST_DIR, "../../utils/logger.ts"), "utf-8");
    expect(source).not.toMatch(/from\s+["'][^"']*shared\/config/);
    expect(source).not.toMatch(/from\s+["']\.\.\/config/);
  });

  it("leaves zero console.* calls in backend production sources", () => {
    const srcRoot = path.resolve(TEST_DIR, "../../..");

    function productionSources(dir: string): Array<{ file: string; source: string }> {
      const files: Array<{ file: string; source: string }> = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === "__tests__" || entry.name === "node_modules") continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          files.push(...productionSources(full));
          continue;
        }
        if (
          (entry.name.endsWith(".ts") || entry.name.endsWith(".js")) &&
          !entry.name.endsWith(".test.ts")
        ) {
          files.push({ file: full, source: fs.readFileSync(full, "utf-8") });
        }
      }
      return files;
    }

    const offenders: string[] = [];
    for (const { file, source } of productionSources(srcRoot)) {
      const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
      if (/\bconsole\./.test(code)) offenders.push(path.relative(srcRoot, file));
    }

    expect(offenders).toEqual([]);
  });
});
