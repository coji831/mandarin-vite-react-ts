/**
 * Unit tests for the Nest exception filter log line (Epic 33 / Story 33-1):
 * `logError` passes `{ requestId, code, message, stack }` and the structured
 * logger lifts the explicit requestId to the top-level `requestId` field.
 * A 4xx logs at `warn` and a 5xx at `error`, so bot probes and client mistakes
 * stay out of the error stream.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { MockInstance } from "vitest";
import { ArgumentsHost, HttpException, NotFoundException } from "@nestjs/common";
import type { Request, Response } from "express";
import { AppExceptionFilter, logError } from "../exception.filter.js";
import { createLogger } from "../../shared/utils/logger.js";

function stderrRecords(spy: MockInstance): Array<Record<string, any>> {
  return spy.mock.calls.map((call) => JSON.parse(String(call[0])) as Record<string, any>);
}

function fakeHost(req: Partial<Request>): {
  host: ArgumentsHost;
  status: ReturnType<typeof vi.fn>;
  json: ReturnType<typeof vi.fn>;
} {
  const status = vi.fn();
  const json = vi.fn();
  const res = { status, json } as unknown as Response;
  status.mockReturnValue(res);
  const host = {
    switchToHttp: () => ({
      getRequest: () => req as Request,
      getResponse: () => res,
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe("exception filter structured log (Story 33-1)", () => {
  let stderrSpy: MockInstance;

  beforeEach(() => {
    stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logError lifts the explicit requestId to top-level and keeps code/message/stack in context", () => {
    const logger = createLogger("NestExceptionFilter");

    logError(
      logger,
      { stack: "Error: boom\n  at handler (/app/src/x.ts:10:5)\n" },
      {
        code: "INTERNAL_ERROR",
        message: "Failed to handle request",
        requestId: "req-logerror-1",
      },
    );

    const [record] = stderrRecords(stderrSpy);
    expect(record).toEqual({
      timestamp: expect.any(String),
      level: "error",
      service: "NestExceptionFilter",
      message: "API Error",
      requestId: "req-logerror-1",
      context: {
        code: "INTERNAL_ERROR",
        message: "Failed to handle request",
        stack: "Error: boom\n  at handler (/app/src/x.ts:10:5)\n",
      },
    });
    expect(record.context).not.toHaveProperty("requestId");
  });

  it("AppExceptionFilter logs the envelope requestId at top level and responds with the envelope", () => {
    const req = { requestId: "req-filter-1234" } as Partial<Request>;
    const { host, status, json } = fakeHost(req);

    new AppExceptionFilter().catch(new HttpException("Boom", 400), host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      code: "INTERNAL_ERROR",
      message: "Boom",
      requestId: "req-filter-1234",
    });

    const [record] = stderrRecords(stderrSpy);
    expect(record.level).toBe("warn");
    expect(record.service).toBe("NestExceptionFilter");
    expect(record.message).toBe("API Error");
    expect(record.requestId).toBe("req-filter-1234");
    expect(record.context).toMatchObject({
      code: "INTERNAL_ERROR",
      message: "Boom",
      stack: expect.any(String),
    });
  });

  it("AppExceptionFilter passes an optional reason through (Epic 34 quota envelope)", () => {
    const req = { requestId: "req-filter-quota" } as Partial<Request>;
    const { host, status, json } = fakeHost(req);

    new AppExceptionFilter().catch(
      new HttpException(
        {
          code: "QUOTA_EXHAUSTED",
          message: "Daily AI quota reached",
          reason: "guest_quota_exhausted",
        },
        429,
      ),
      host,
    );

    expect(status).toHaveBeenCalledWith(429);
    expect(json).toHaveBeenCalledWith({
      code: "QUOTA_EXHAUSTED",
      message: "Daily AI quota reached",
      reason: "guest_quota_exhausted",
      requestId: "req-filter-quota",
    });
  });

  it("AppExceptionFilter passes an optional resetAt through (Epic 44 made-for-you refusal)", () => {
    const req = { requestId: "req-filter-reset" } as Partial<Request>;
    const { host, status, json } = fakeHost(req);

    new AppExceptionFilter().catch(
      new HttpException(
        {
          code: "QUOTA_EXHAUSTED",
          message: "Failed to generate content: the made-for-you quota is exhausted",
          reason: "headroom",
          resetAt: "2026-12-22T00:00:00.000Z",
        },
        429,
      ),
      host,
    );

    expect(status).toHaveBeenCalledWith(429);
    expect(json).toHaveBeenCalledWith({
      code: "QUOTA_EXHAUSTED",
      message: "Failed to generate content: the made-for-you quota is exhausted",
      reason: "headroom",
      resetAt: "2026-12-22T00:00:00.000Z",
      requestId: "req-filter-reset",
    });
  });

  it("AppExceptionFilter omits resetAt from the envelope when the body does not carry it", () => {
    const req = { requestId: "req-filter-no-reset" } as Partial<Request>;
    const { host, json } = fakeHost(req);

    new AppExceptionFilter().catch(
      new HttpException({ code: "QUOTA_EXHAUSTED", message: "Daily AI quota reached" }, 429),
      host,
    );

    const body = json.mock.calls[0][0] as Record<string, unknown>;
    expect(body).not.toHaveProperty("resetAt");
  });

  it("AppExceptionFilter keeps the pre-resetAt envelope exact when the body has no resetAt (epic 44 regression)", () => {
    const req = { requestId: "req-filter-exact" } as Partial<Request>;
    const { host, status, json } = fakeHost(req);

    new AppExceptionFilter().catch(
      new HttpException({ code: "QUOTA_EXHAUSTED", message: "Daily AI quota reached" }, 429),
      host,
    );

    expect(status).toHaveBeenCalledWith(429);
    expect(json.mock.calls[0][0]).toStrictEqual({
      code: "QUOTA_EXHAUSTED",
      message: "Daily AI quota reached",
      requestId: "req-filter-exact",
    });
  });

  it("AppExceptionFilter logs a 404 (bot probe for a missing page) at warn, not error", () => {
    const req = { requestId: "req-filter-404" } as Partial<Request>;
    const { host, status } = fakeHost(req);

    new AppExceptionFilter().catch(new NotFoundException("Cannot GET /wp-login.php"), host);

    expect(status).toHaveBeenCalledWith(404);
    const records = stderrRecords(stderrSpy);
    expect(records).toHaveLength(1);
    expect(records[0].level).toBe("warn");
    expect(records[0].message).toBe("API Error");
    expect(records.some((r) => r.level === "error")).toBe(false);
  });

  it("AppExceptionFilter still logs an unexpected error (500) at error", () => {
    const req = { requestId: "req-filter-500" } as Partial<Request>;
    const { host, status } = fakeHost(req);

    new AppExceptionFilter().catch(new Error("database down"), host);

    expect(status).toHaveBeenCalledWith(500);
    const [record] = stderrRecords(stderrSpy);
    expect(record.level).toBe("error");
    expect(record.context).toMatchObject({ code: "INTERNAL_ERROR", message: "database down" });
  });

  it("AppExceptionFilter generates a requestId when req.requestId is absent", () => {
    const { host, json } = fakeHost({});

    new AppExceptionFilter().catch(new Error("unexpected"), host);

    const [record] = stderrRecords(stderrSpy);
    const body = json.mock.calls[0][0] as { requestId: string };
    expect(record.requestId).toBe(body.requestId);
  });
});
