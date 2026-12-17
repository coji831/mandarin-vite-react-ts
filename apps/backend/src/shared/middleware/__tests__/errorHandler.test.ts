// apps/backend/src/shared/middleware/__tests__/errorHandler.test.ts
// Test for requestIdMiddleware (the Express errorHandler's envelope is
// reproduced by the Nest AppExceptionFilter, covered by the integration
// parity harness). Epic 33 / Story 33-1 adds X-Request-Id validation and
// AsyncLocalStorage request-context propagation.

import { describe, test, expect, beforeEach } from "vitest";
import express from "express";
import request from "supertest";
import { requestIdMiddleware } from "../errorHandler.js";
import { currentRequestId } from "../../observability/request-context.js";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

describe("requestIdMiddleware", () => {
  let app: express.Application;
  beforeEach(() => {
    app = express();
    app.use(requestIdMiddleware);
    app.get("/ok", (_req, res) => {
      res.status(200).json({ ok: true });
    });
    app.get("/als", (_req, res) => {
      setImmediate(() => {
        res.status(200).json({ requestId: currentRequestId() });
      });
    });
  });

  test("sets X-Request-Id on the response", async () => {
    const res = await request(app).get("/ok");
    expect(res.status).toBe(200);
    expect(res.headers).toHaveProperty("x-request-id");
  });

  test("generates a requestId when the client does not supply one", async () => {
    const res = await request(app).get("/ok");
    expect(res.body.requestId).toBeUndefined(); // requestId lives on req, not body
    expect(typeof res.headers["x-request-id"]).toBe("string");
    expect(res.headers["x-request-id"]).toMatch(UUID_PATTERN);
  });

  test("echoes a valid client-supplied X-Request-Id", async () => {
    const res = await request(app).get("/ok").set("X-Request-Id", "client-rid-1");
    expect(res.headers["x-request-id"]).toBe("client-rid-1");
  });

  test.each([
    ["too short", "abc123"],
    ["too long", "a".repeat(65)],
    ["contains spaces", "valid id with spaces"],
    ["contains invalid chars", "rid-<script>"],
  ])(
    "rejects an invalid client-supplied X-Request-Id (%s) and generates a UUID",
    async (_label, header) => {
      const res = await request(app).get("/ok").set("X-Request-Id", header);

      expect(res.status).toBe(200);
      expect(res.headers["x-request-id"]).not.toBe(header);
      expect(res.headers["x-request-id"]).toMatch(UUID_PATTERN);
    },
  );

  test("rejects a newline-injected X-Request-Id header (log injection)", () => {
    const req = {
      headers: { "x-request-id": "rid-1234\ninjected" },
    } as unknown as express.Request;
    const headers: Record<string, string> = {};
    const res = {
      setHeader: (name: string, value: string) => {
        headers[name] = value;
      },
    } as unknown as express.Response;
    let nextCalled = false;

    requestIdMiddleware(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(true);
    expect(req.requestId).toMatch(UUID_PATTERN);
    expect(headers["X-Request-Id"]).toBe(req.requestId);
  });

  test("accepts the boundary lengths 8 and 64", async () => {
    const min = "a".repeat(8);
    const max = "a".repeat(64);

    const resMin = await request(app).get("/ok").set("X-Request-Id", min);
    const resMax = await request(app).get("/ok").set("X-Request-Id", max);

    expect(resMin.headers["x-request-id"]).toBe(min);
    expect(resMax.headers["x-request-id"]).toBe(max);
  });

  test("runs next() inside the ALS request context with the resolved requestId", async () => {
    const res = await request(app).get("/als").set("X-Request-Id", "als-rid-12345");

    expect(res.status).toBe(200);
    expect(res.body.requestId).toBe("als-rid-12345");
    expect(res.headers["x-request-id"]).toBe("als-rid-12345");
  });

  test("puts a generated UUID in the ALS context when the header is invalid", async () => {
    const res = await request(app).get("/als").set("X-Request-Id", "bad");

    expect(res.body.requestId).toMatch(UUID_PATTERN);
    expect(res.body.requestId).toBe(res.headers["x-request-id"]);
  });

  test("does not leak the request context after the response", async () => {
    await request(app).get("/als");
    expect(currentRequestId()).toBeUndefined();
  });
});
