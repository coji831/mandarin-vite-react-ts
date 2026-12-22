/**
 * @file apps/backend/src/nest/__tests__/rate-limit-exam-prep.test.ts
 * @description The exam-prep limiter (Epic 46): configuration, the 429 after the cap, and the
 *   proof that `configureNestShellApp` mounts it on the four POST routes and not on attempts.
 */
import { describe, expect, it, vi } from "vitest";
import express from "express";
import type { INestApplication } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";
import { configureNestShellApp } from "../configure-app.js";
import {
  EXAM_PREP_LIMITED_PATHS,
  EXAM_PREP_LIMITER_CONFIG,
  EXAM_PREP_LIMITER_MAX,
  rateLimitExamPrep,
} from "../rate-limit.config.js";

function stubResponse() {
  const response = {
    statusCode: 200,
    body: undefined as unknown,
    headersSent: false,
    onSettle: undefined as (() => void) | undefined,
    status(code: number) {
      response.statusCode = code;
      return response;
    },
    send(body: unknown) {
      response.body = body;
      response.headersSent = true;
      response.onSettle?.();
      return response;
    },
    json(body: unknown) {
      return response.send(body);
    },
    setHeader() {},
    getHeader() {
      return undefined;
    },
  };
  return response;
}

function runLimiter(ip: string, response: ReturnType<typeof stubResponse>): Promise<boolean> {
  const request = {
    ip,
    method: "POST",
    headers: {},
    socket: { remoteAddress: ip },
    app: { get: () => undefined },
  } as unknown as Request;
  return new Promise((resolve) => {
    response.onSettle = () => resolve(false);
    const next: NextFunction = () => resolve(true);
    rateLimitExamPrep(request, response as unknown as Response, next);
  });
}

describe("EXAM_PREP_LIMITER_CONFIG", () => {
  it("allows the named cap per minute with the RATE_LIMIT code body", () => {
    expect(EXAM_PREP_LIMITER_CONFIG).toMatchObject({
      windowMs: 60 * 1000,
      max: EXAM_PREP_LIMITER_MAX,
      message: { error: "Too many exam prep requests.", code: "RATE_LIMIT" },
    });
  });
});

describe("rateLimitExamPrep", () => {
  it("passes the capped requests from one IP and answers the next with 429", async () => {
    const ip = "198.51.100.90";
    for (let attempt = 1; attempt <= EXAM_PREP_LIMITER_MAX; attempt += 1) {
      expect(await runLimiter(ip, stubResponse())).toBe(true);
    }
    const blocked = stubResponse();
    expect(await runLimiter(ip, blocked)).toBe(false);
    expect(blocked.statusCode).toBe(429);
    expect(blocked.body).toEqual({ error: "Too many exam prep requests.", code: "RATE_LIMIT" });
  });
});

describe("configureNestShellApp exam-prep wiring", () => {
  it("mounts the limiter on mocks/start, mocks/submit, predictions and summaries only", () => {
    const expressApp = express();
    const use = vi.spyOn(expressApp, "use");
    const app = {
      getHttpAdapter: () => ({ getInstance: () => expressApp }),
      setGlobalPrefix: vi.fn(),
      enableCors: vi.fn(),
      use: vi.fn(),
      enableShutdownHooks: vi.fn(),
    } as unknown as INestApplication;

    configureNestShellApp(app);

    const mounted = use.mock.calls
      .filter((call) => call[1] === rateLimitExamPrep)
      .map((call) => call[0]);
    expect(mounted).toEqual([
      "/api/v1/exam-prep/mocks/start",
      "/api/v1/exam-prep/mocks/submit",
      "/api/v1/exam-prep/predictions",
      "/api/v1/exam-prep/summaries",
    ]);
    expect([...EXAM_PREP_LIMITED_PATHS]).toEqual(mounted);
    expect(mounted).not.toContain("/api/v1/exam-prep/attempts");
  });
});
