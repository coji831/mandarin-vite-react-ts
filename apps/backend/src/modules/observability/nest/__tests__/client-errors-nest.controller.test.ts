/**
 * Unit tests for `ClientErrorsNestController` (Epic 33 / Story 33-8, D17–D18).
 *
 * Covers the public `POST /api/v1/client-errors` capture path:
 *   - valid payload -> 202 `{ accepted: true, requestId }` + exactly one JSON
 *     log line (`level: "warn"`, `service: "ClientErrors"`, `message: "Client
 *     error captured"`, top-level `requestId`, `event: "client_error"`,
 *     `context: { name, message, route, source }`);
 *   - unknown key / oversize / bad source / malformed body -> 400
 *     `BadRequestException({ code: "VALIDATION_ERROR", message })`, serialized
 *     by `AppExceptionFilter` with `requestId`, and no log line;
 *   - `requestId` echoed from the validated `X-Request-Id` (`requestIdMiddleware`
 *     / D4) or a fresh UUID;
 *   - guest-safe (no auth guard);
 *   - rate-limit wiring: `CLIENT_ERRORS_LIMITER_CONFIG` (30/min per IP) and
 *     the path-scoped mount in `configure-app.ts`.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { MockInstance } from "vitest";

// Set the level before the logger module is imported (it caches LOG_LEVEL at
// module load) so `warn` lines are always emitted by these tests.
vi.hoisted(() => {
  process.env.LOG_LEVEL = "debug";
});

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import request from "supertest";
import { BadRequestException, type ArgumentsHost } from "@nestjs/common";
import type { Request, Response } from "express";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import {
  ClientErrorsNestController,
  type ClientErrorResponse,
} from "../client-errors-nest.controller.js";
import type { ClientErrorPayload } from "../../client-errors.schema.js";
import {
  CLIENT_ERRORS_LIMITER_CONFIG,
  rateLimitClientErrors,
} from "../../../../nest/rate-limit.config.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import { requestIdMiddleware } from "../../../../shared/middleware/errorHandler.js";
import { runWithRequestId } from "../../../../shared/observability/request-context.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALID_PAYLOAD: ClientErrorPayload = {
  name: "TypeError",
  message: "Cannot read properties of undefined (reading 'x')",
  route: "/learn/speaking",
  source: "unhandledrejection",
  requestId: "0b0e6f5c-7c3e-4f0e-9d5a-2f4f6a1b2c3d",
};

function makeReq(requestId?: string): Request {
  return { headers: {}, requestId } as unknown as Request;
}

function makeMiddlewareReq(header?: string): Request {
  const headers: Record<string, string | string[] | undefined> = {};
  if (header !== undefined) headers["x-request-id"] = header;
  return { headers } as unknown as Request;
}

function makeResStub(): { res: Response; setHeader: ReturnType<typeof vi.fn> } {
  const setHeader = vi.fn();
  return { res: { setHeader } as unknown as Response, setHeader };
}

function catchError(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error("expected handler to throw");
}

function jsonLines(spy: MockInstance): Record<string, unknown>[] {
  return spy.mock.calls.map((call) => JSON.parse(String(call[0])) as Record<string, unknown>);
}

function fakeExceptionHost(req: { requestId?: string }): {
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
      getRequest: () => req,
      getResponse: () => res,
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe("ClientErrorsNestController (Story 33-8)", () => {
  let controller: ClientErrorsNestController;
  let stdoutSpy: MockInstance;
  let stderrSpy: MockInstance;

  beforeEach(() => {
    controller = new ClientErrorsNestController();
    stdoutSpy = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("pins the decorator path to ROUTE_PATTERNS.clientErrors", () => {
    expect(ROUTE_PATTERNS.clientErrors).toBe("/v1/client-errors");
  });

  describe("valid payload -> 202 + exactly one structured log line", () => {
    it("returns { accepted: true, requestId } and writes one warn client_error line", () => {
      const requestId = "req-client-error-1";

      const result = controller.captureClientError(VALID_PAYLOAD, makeReq(requestId));

      expect(result).toEqual<ClientErrorResponse>({ accepted: true, requestId });
      expect(stdoutSpy).not.toHaveBeenCalled();
      expect(stderrSpy).toHaveBeenCalledTimes(1);

      const line = String(stderrSpy.mock.calls[0][0]);
      expect(line.endsWith("\n")).toBe(true);
      expect(line.split("\n")).toHaveLength(2); // single JSON line + trailing newline

      const records = jsonLines(stderrSpy);
      expect(records).toHaveLength(1);
      expect(records[0]).toEqual({
        timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/),
        level: "warn",
        service: "ClientErrors",
        message: "Client error captured",
        requestId,
        event: "client_error",
        context: {
          name: VALID_PAYLOAD.name,
          message: VALID_PAYLOAD.message,
          route: VALID_PAYLOAD.route,
          source: VALID_PAYLOAD.source,
        },
      });
      expect(Object.keys(records[0].context as Record<string, unknown>).sort()).toEqual([
        "message",
        "name",
        "route",
        "source",
      ]);
    });

    it("retains a message with a newline as one JSON line (no log injection)", () => {
      const payload: ClientErrorPayload = {
        ...VALID_PAYLOAD,
        message: "line1\nline2",
      };

      controller.captureClientError(payload, makeReq("req-client-error-nl"));

      expect(stderrSpy).toHaveBeenCalledTimes(1);
      const line = String(stderrSpy.mock.calls[0][0]);
      expect(line.split("\n")).toHaveLength(2);
      const record = jsonLines(stderrSpy)[0];
      expect((record.context as Record<string, unknown>).message).toBe("line1\nline2");
    });

    it("lifts the ALS requestId to the top-level log field", () => {
      const requestId = "als-client-error-1";

      const result = runWithRequestId(requestId, () =>
        controller.captureClientError(VALID_PAYLOAD, makeReq(requestId)),
      );

      expect(result.requestId).toBe(requestId);
      const records = jsonLines(stderrSpy);
      expect(records).toHaveLength(1);
      expect(records[0].requestId).toBe(requestId);
    });

    it("accepts payloads without the optional requestId", () => {
      const { requestId: _omitted, ...withoutRequestId } = VALID_PAYLOAD;

      const result = controller.captureClientError(withoutRequestId, makeReq("req-no-body-id"));

      expect(result).toEqual({ accepted: true, requestId: "req-no-body-id" });
      expect(stderrSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe("requestId echo / generation (D4)", () => {
    it("echoes the validated X-Request-Id set by requestIdMiddleware", () => {
      const headerId = "client-req-123456";
      const req = makeMiddlewareReq(headerId);
      const { res, setHeader } = makeResStub();
      let result: ClientErrorResponse | undefined;

      requestIdMiddleware(req, res, () => {
        result = controller.captureClientError(VALID_PAYLOAD, req);
      });

      expect(req.requestId).toBe(headerId);
      expect(setHeader).toHaveBeenCalledWith("X-Request-Id", headerId);
      expect(result).toEqual({ accepted: true, requestId: headerId });
      expect(jsonLines(stderrSpy)[0].requestId).toBe(headerId);
    });

    it("generates a fresh UUID when the X-Request-Id header is invalid or absent", () => {
      const req = makeMiddlewareReq("not a valid id!");
      const { res } = makeResStub();
      let result: ClientErrorResponse | undefined;

      requestIdMiddleware(req, res, () => {
        result = controller.captureClientError(VALID_PAYLOAD, req);
      });

      expect(result?.requestId).not.toBe("not a valid id!");
      expect(result?.requestId).toMatch(UUID_RE);
      expect(jsonLines(stderrSpy)[0].requestId).toBe(result?.requestId);
    });

    it("generates a fresh UUID when req.requestId is absent (direct invocation)", () => {
      const result = controller.captureClientError(VALID_PAYLOAD, makeReq());

      expect(result.accepted).toBe(true);
      expect(result.requestId).toMatch(UUID_RE);
      expect(jsonLines(stderrSpy)[0].requestId).toBe(result.requestId);
    });
  });

  describe("invalid payload -> 400 VALIDATION_ERROR envelope", () => {
    const INVALID_CASES: Array<[string, unknown]> = [
      ["unknown key (strict)", { ...VALID_PAYLOAD, stack: "Error: boom" }],
      ["unknown key with PII", { ...VALID_PAYLOAD, email: "a@b.c" }],
      ["oversize name (101)", { ...VALID_PAYLOAD, name: "n".repeat(101) }],
      ["oversize message (201)", { ...VALID_PAYLOAD, message: "m".repeat(201) }],
      ["oversize route (121)", { ...VALID_PAYLOAD, route: `/${"r".repeat(120)}` }],
      ["empty name", { ...VALID_PAYLOAD, name: "" }],
      ["bad source", { ...VALID_PAYLOAD, source: "console" }],
      ["missing message", { name: "Error", route: "/", source: "error" }],
      ["bad requestId format", { ...VALID_PAYLOAD, requestId: "short" }],
      ["non-string name", { ...VALID_PAYLOAD, name: 42 }],
      ["null body", null],
      ["array body", []],
      ["string body", "not-an-object"],
    ];

    it.each(INVALID_CASES)("rejects %s with 400 and writes no log line", (_label, body) => {
      const error = catchError(() => controller.captureClientError(body, makeReq("req-invalid-1")));

      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getStatus()).toBe(400);
      expect((error as BadRequestException).getResponse()).toEqual({
        code: "VALIDATION_ERROR",
        message: "Failed to capture client error",
      });
      expect(stderrSpy).not.toHaveBeenCalled();
      expect(stdoutSpy).not.toHaveBeenCalled();
    });

    it("accepts the exact length caps (100/200/120) with valid source and requestId", () => {
      const payload: ClientErrorPayload = {
        name: "n".repeat(100),
        message: "m".repeat(200),
        route: `/${"r".repeat(119)}`,
        source: "react-boundary",
        requestId: "req-exact-cap-1",
      };

      const result = controller.captureClientError(payload, makeReq(payload.requestId));

      expect(result).toEqual({ accepted: true, requestId: "req-exact-cap-1" });
      expect(stderrSpy).toHaveBeenCalledTimes(1);
    });

    it("AppExceptionFilter serializes the 400 with code, message and requestId", () => {
      const error = catchError(() =>
        controller.captureClientError({ ...VALID_PAYLOAD, extra: true }, makeReq("req-400")),
      );
      const { host, status, json } = fakeExceptionHost({ requestId: "req-client-400" });

      new AppExceptionFilter().catch(error, host);

      expect(status).toHaveBeenCalledWith(400);
      expect(json).toHaveBeenCalledWith({
        code: "VALIDATION_ERROR",
        message: "Failed to capture client error",
        requestId: "req-client-400",
      });
    });
  });

  describe("guest-safe (no auth)", () => {
    it("accepts a request with no Authorization header or user identity", () => {
      const req = { headers: {}, requestId: "req-guest-12345" } as unknown as Request;

      const result = controller.captureClientError(VALID_PAYLOAD, req);

      expect(result).toEqual({ accepted: true, requestId: "req-guest-12345" });
    });

    it("declares no auth guard on the controller or handler", () => {
      const controllerPath = path.resolve(__dirname, "../client-errors-nest.controller.ts");
      const source = fs.readFileSync(controllerPath, "utf-8");

      expect(source).toContain('@Controller("v1")');
      expect(source).toContain('@Post("client-errors")');
      expect(source).toContain("@HttpCode(202)");
      expect(source).not.toMatch(/UseGuards|AuthGuard/);
    });
  });

  describe("rate-limit wiring (CLIENT_ERRORS_LIMITER_CONFIG)", () => {
    it("configures 30 requests per minute per IP", () => {
      expect(CLIENT_ERRORS_LIMITER_CONFIG.windowMs).toBe(60 * 1000);
      expect(CLIENT_ERRORS_LIMITER_CONFIG.max).toBe(30);
      expect(CLIENT_ERRORS_LIMITER_CONFIG.standardHeaders).toBe(true);
      expect(CLIENT_ERRORS_LIMITER_CONFIG.legacyHeaders).toBe(false);
      expect(CLIENT_ERRORS_LIMITER_CONFIG.message).toEqual({
        error: "Too many client error reports.",
        code: "RATE_LIMIT",
      });
    });

    it("is mounted path-scoped in configure-app.ts", () => {
      const configureAppPath = path.resolve(__dirname, "../../../../nest/configure-app.ts");
      const source = fs.readFileSync(configureAppPath, "utf-8");

      expect(source).toContain("rateLimitClientErrors");
      expect(source).toMatch(
        /expressApp\.use\(["']\/api\/v1\/client-errors["'],\s*rateLimitClientErrors\)/,
      );
    });

    it("returns 429 after 30 requests from the same IP within the window", async () => {
      const app = express();
      app.set("trust proxy", 1);
      app.use(express.json());
      app.use("/api/v1/client-errors", rateLimitClientErrors);
      app.post("/api/v1/client-errors", (_req, res) => {
        res.status(202).json({ accepted: true });
      });

      // Dedicated TEST-NET-3 IP so this limiter bucket is unique to this test.
      const ip = "203.0.113.77";
      for (let i = 0; i < 30; i += 1) {
        const allowed = await request(app)
          .post("/api/v1/client-errors")
          .set("X-Forwarded-For", ip)
          .send({});
        expect(allowed.status).toBe(202);
      }

      const limited = await request(app)
        .post("/api/v1/client-errors")
        .set("X-Forwarded-For", ip)
        .send({});

      expect(limited.status).toBe(429);
      expect(limited.body).toEqual({
        error: "Too many client error reports.",
        code: "RATE_LIMIT",
      });
    });
  });
});
