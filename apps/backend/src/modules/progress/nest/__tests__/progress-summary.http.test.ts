/**
 * @file apps/backend/src/modules/progress/nest/__tests__/progress-summary.http.test.ts
 * @description Epic 53 / Story 53-2: hermetic HTTP tests for `GET /v1/progress/summary`. A guest gets 401 before the
 *   handler runs; a missing or out-of-range `tzOffsetMinutes` is 400; a service failure is 500 with no counts.
 */
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { ProgressNestController } from "../progress-nest.controller.js";
import { ProgressSummaryService } from "../../services/ProgressSummaryService.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import { RequireAuthGuard } from "../../../../nest/guards/require-auth.guard.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

const SUMMARY = {
  level: 1,
  words: { total: 497, read: 3, hear: null, say: null },
  characters: { total: 72, write: 1 },
  week: { days: 2, reviews: 9 },
  hasActivity: true,
} as const;

describe("GET /v1/progress/summary HTTP contract (hermetic)", () => {
  let app: INestApplication;
  const verifyAccessToken = vi.fn();
  const summary = vi.fn();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProgressNestController],
      providers: [
        { provide: ProgressSummaryService, useValue: { summary } },
        { provide: JwtService, useValue: { verifyAccessToken } },
        RequireAuthGuard,
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new AppExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    summary.mockResolvedValue(SUMMARY);
    verifyAccessToken.mockReturnValue({ userId: "user-1", role: "LEARNER" });
  });

  function expectErrorEnvelope(res: request.Response, status: number, code: string): void {
    expect(res.status).toBe(status);
    expect(res.body).toEqual(expect.objectContaining({ code, requestId: expect.any(String) }));
    expect(Object.keys(res.body).sort()).toEqual(["code", "message", "requestId"]);
  }

  it("returns the summary for a signed-in learner with the offset in minutes", async () => {
    const res = await request(app.getHttpServer())
      .get("/v1/progress/summary?tzOffsetMinutes=420")
      .set("Authorization", "Bearer valid-token");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: SUMMARY });
    expect(summary).toHaveBeenCalledWith("user-1", 420, expect.any(Date), 1);
  });

  it("accepts the widest offsets on both sides", async () => {
    for (const offset of ["-840", "840", "-420", "0"]) {
      const res = await request(app.getHttpServer())
        .get(`/v1/progress/summary?tzOffsetMinutes=${offset}`)
        .set("Authorization", "Bearer valid-token");
      expect(res.status).toBe(200);
    }
  });

  it("a guest is 401 AUTH_REQUIRED and nothing is read", async () => {
    const res = await request(app.getHttpServer()).get("/v1/progress/summary?tzOffsetMinutes=420");
    expectErrorEnvelope(res, 401, "AUTH_REQUIRED");
    expect(summary).not.toHaveBeenCalled();
  });

  it.each([
    ["missing", "/v1/progress/summary"],
    ["out of range above", "/v1/progress/summary?tzOffsetMinutes=841"],
    ["out of range below", "/v1/progress/summary?tzOffsetMinutes=-841"],
    ["not a number", "/v1/progress/summary?tzOffsetMinutes=abc"],
    ["fractional", "/v1/progress/summary?tzOffsetMinutes=7.5"],
  ])("a %s offset is 400 and nothing is read", async (_label, path) => {
    const res = await request(app.getHttpServer())
      .get(path)
      .set("Authorization", "Bearer valid-token");
    expectErrorEnvelope(res, 400, "VALIDATION_ERROR");
    expect(summary).not.toHaveBeenCalled();
  });

  it("a failed source is 500 LOAD_ERROR with no counts", async () => {
    summary.mockRejectedValue(new Error("db down"));

    const res = await request(app.getHttpServer())
      .get("/v1/progress/summary?tzOffsetMinutes=420")
      .set("Authorization", "Bearer valid-token");

    expectErrorEnvelope(res, 500, "LOAD_ERROR");
    expect(res.body.data).toBeUndefined();
  });
});
