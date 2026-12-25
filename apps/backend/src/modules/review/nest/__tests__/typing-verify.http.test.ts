/**
 * @file apps/backend/src/modules/review/nest/__tests__/typing-verify.http.test.ts
 * @description Epic 40 / Story 40-3 hermetic HTTP contract for
 * `POST /v1/study/typing/verify`: 200 `{ is_correct }` for a correct and a wrong
 * candidate (each writes on `digital_recognition`), 400 body validation, 404 for
 * an unknown item, 500 with no `is_correct` when the write fails, and the
 * `RequireAuthGuard` wrapping (401 for a guest). Real controller, service and
 * guard; fixture repositories.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import cookieParser from "cookie-parser";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

process.env.REDIS_URL = "";
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://localhost:5432/test";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "test-jwt-secret-for-unit-tests";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "test-jwt-refresh-secret";

const { TypingNestController } = await import("../typing-nest.controller.js");
const { TypingVerifyService } = await import("../../services/TypingVerifyService.js");
const { RequireAuthGuard } = await import("../../../../nest/guards/require-auth.guard.js");
const { DenyAdminStudyWriteGuard } =
  await import("../../../../nest/guards/deny-admin-study-write.guard.js");
const { AppExceptionFilter } = await import("../../../../nest/exception.filter.js");
const { JwtService } = await import("../../../../shared/infrastructure/security/JwtService.js");

const jwtService = new JwtService();
const recordRating = vi.fn();
const findCharacterForTyping = vi.fn();

const ROUTE = ROUTE_PATTERNS.studyTypingVerify;
const validBody = { itemId: "ch_1001", candidate: "好" };

describe("POST /v1/study/typing/verify (Story 40-3, hermetic)", () => {
  let app: INestApplication;
  let server: Server;
  let authHeader: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [TypingNestController],
      providers: [
        {
          provide: TypingVerifyService,
          useValue: new TypingVerifyService(
            { recordRating },
            { findCharacterForTyping },
            { record: vi.fn() },
          ),
        },
        { provide: JwtService, useValue: jwtService },
        RequireAuthGuard,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new AppExceptionFilter());
    app.use(cookieParser());
    await app.init();
    server = app.getHttpServer() as Server;
    authHeader = `Bearer ${jwtService.generateAccessToken("user-1")}`;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    findCharacterForTyping.mockResolvedValue({ id: "ch_1001", glyph: "好" });
    recordRating.mockResolvedValue({ nextReview: new Date(), intervalDays: 1, studyCount: 1 });
  });

  it("returns 200 is_correct true and writes good on digital_recognition for the correct candidate", async () => {
    const res = await request(server).post(ROUTE).set("Authorization", authHeader).send(validBody);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ is_correct: true });
    expect(recordRating).toHaveBeenCalledWith("user-1", {
      itemType: "character",
      itemId: "ch_1001",
      rating: "good",
      skillDimension: "digital_recognition",
    });
  });

  it("returns 200 is_correct false and writes again on digital_recognition for a wrong candidate", async () => {
    const res = await request(server)
      .post(ROUTE)
      .set("Authorization", authHeader)
      .send({ ...validBody, candidate: "中" });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ is_correct: false });
    expect(recordRating).toHaveBeenCalledWith(
      "user-1",
      expect.objectContaining({ rating: "again", skillDimension: "digital_recognition" }),
    );
  });

  it("returns 400 VALIDATION_ERROR for an invalid body and writes nothing", async () => {
    for (const bad of [
      {},
      { itemId: "ch_1001" },
      { candidate: "好" },
      { itemId: "", candidate: "好" },
      { itemId: "ch_1001", candidate: "   " },
      { itemId: 7, candidate: "好" },
      { itemId: "a".repeat(65), candidate: "好" },
      { itemId: "ch_1001", candidate: "好".repeat(65) },
    ]) {
      const res = await request(server).post(ROUTE).set("Authorization", authHeader).send(bad);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("VALIDATION_ERROR");
    }
    expect(recordRating).not.toHaveBeenCalled();
  });

  it("accepts itemId and candidate at exactly the 64-character maximum", async () => {
    const res = await request(server)
      .post(ROUTE)
      .set("Authorization", authHeader)
      .send({ itemId: "a".repeat(64), candidate: "好".repeat(64) });
    expect(res.status).toBe(200);
    expect(findCharacterForTyping).toHaveBeenCalledWith("a".repeat(64));
  });

  it("returns 404 NOT_FOUND with the Failed-to message for an unknown item and writes nothing", async () => {
    findCharacterForTyping.mockResolvedValue(null);
    const res = await request(server).post(ROUTE).set("Authorization", authHeader).send(validBody);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe("NOT_FOUND");
    expect(res.body.message).toBe("Failed to verify typing");
    expect(recordRating).not.toHaveBeenCalled();
  });

  it("returns 500 UPDATE_FAILED with no is_correct when the SRS write fails", async () => {
    recordRating.mockRejectedValue(new Error("db down"));
    const res = await request(server)
      .post(ROUTE)
      .set("Authorization", authHeader)
      .send({ ...validBody, candidate: "中" });
    expect(res.status).toBe(500);
    expect(res.body.code).toBe("UPDATE_FAILED");
    expect(res.body.message).toBe("Failed to verify typing");
    expect(res.body).not.toHaveProperty("is_correct");
  });

  it("returns 401 for a guest", async () => {
    const res = await request(server).post(ROUTE).send(validBody);
    expect(res.status).toBe(401);
    expect(recordRating).not.toHaveBeenCalled();
  });

  it("registers RequireAuthGuard then DenyAdminStudyWriteGuard on the route", () => {
    const guards = Reflect.getMetadata(
      "__guards__",
      TypingNestController.prototype.verify,
    ) as unknown[];
    expect(guards).toEqual([RequireAuthGuard, DenyAdminStudyWriteGuard]);
  });
});
