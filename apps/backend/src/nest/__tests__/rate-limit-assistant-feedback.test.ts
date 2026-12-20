/**
 * @file apps/backend/src/nest/__tests__/rate-limit-assistant-feedback.test.ts
 * @description The assistant feedback limiter (Epic 42 / Story 42-6): 10 requests per minute per
 *   IP on POST /v1/assistant/feedback, and the 11th answers 429 with the `{ error, code }` body.
 *   The express request and response are minimal stubs; the limiter is the real express-rate-limit.
 */
import { describe, expect, it } from "vitest";
import type { NextFunction, Request, Response } from "express";
import {
  ASSISTANT_FEEDBACK_LIMITER_CONFIG,
  rateLimitAssistantFeedback,
} from "../rate-limit.config.js";

interface StubResponse {
  statusCode: number;
  body: unknown;
  headers: Map<string, string>;
  headersSent: boolean;
  /** Invoked when the limiter writes a response (the request was blocked). */
  onSettle: (() => void) | undefined;
  status(code: number): StubResponse;
  send(body: unknown): StubResponse;
  json(body: unknown): StubResponse;
  setHeader(name: string, value: string): void;
  getHeader(name: string): string | undefined;
}

function stubResponse(): StubResponse {
  const settle = (response: StubResponse, body: unknown): StubResponse => {
    response.body = body;
    response.headersSent = true;
    response.onSettle?.();
    return response;
  };
  const response: StubResponse = {
    statusCode: 200,
    body: undefined,
    headers: new Map<string, string>(),
    headersSent: false,
    onSettle: undefined,
    status(code: number) {
      response.statusCode = code;
      return response;
    },
    send(body: unknown) {
      return settle(response, body);
    },
    json(body: unknown) {
      return settle(response, body);
    },
    setHeader(name: string, value: string) {
      response.headers.set(name.toLowerCase(), value);
    },
    getHeader(name: string) {
      return response.headers.get(name.toLowerCase());
    },
  };
  return response;
}

function stubRequest(ip: string): Request {
  return {
    ip,
    method: "POST",
    headers: {},
    socket: { remoteAddress: ip },
    app: { get: () => undefined },
  } as unknown as Request;
}

/** Resolves true when the limiter calls `next` and false when it writes the 429 response. */
function runLimiter(request: Request, response: StubResponse): Promise<boolean> {
  return new Promise((resolve) => {
    response.onSettle = () => resolve(false);
    const next: NextFunction = () => resolve(true);
    rateLimitAssistantFeedback(request, response as unknown as Response, next);
  });
}

describe("ASSISTANT_FEEDBACK_LIMITER_CONFIG", () => {
  it("allows 10 requests per minute with the RATE_LIMIT code body", () => {
    expect(ASSISTANT_FEEDBACK_LIMITER_CONFIG).toMatchObject({
      windowMs: 60 * 1000,
      max: 10,
      message: { error: "Too many feedback requests.", code: "RATE_LIMIT" },
      standardHeaders: true,
      legacyHeaders: false,
    });
  });
});

describe("rateLimitAssistantFeedback", () => {
  it("passes the first 10 requests from one IP and answers the 11th with 429", async () => {
    const ip = "198.51.100.42";
    for (let attempt = 1; attempt <= 10; attempt += 1) {
      const response = stubResponse();
      expect(await runLimiter(stubRequest(ip), response)).toBe(true);
    }

    const blocked = stubResponse();
    expect(await runLimiter(stubRequest(ip), blocked)).toBe(false);
    expect(blocked.statusCode).toBe(429);
    expect(blocked.body).toEqual({ error: "Too many feedback requests.", code: "RATE_LIMIT" });
  });

  it("keeps a separate counter for each IP", async () => {
    for (let attempt = 1; attempt <= 10; attempt += 1) {
      await runLimiter(stubRequest("198.51.100.50"), stubResponse());
    }

    const otherIp = stubResponse();
    expect(await runLimiter(stubRequest("198.51.100.51"), otherIp)).toBe(true);
    expect(otherIp.statusCode).toBe(200);
  });
});
