/**
 * @file apps/backend/src/modules/speaking-guardrail/nest/__tests__/speaking-guardrail-nest.controller.test.ts
 * @description Hermetic HTTP tests for `SpeakingGuardrailNestController`
 * (Epic 37 / Story 37-2): guard wiring, validation envelope, replay and target
 * bounds through the real `AppExceptionFilter`.
 */
import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import { GUARDS_METADATA } from "@nestjs/common/constants.js";
import request from "supertest";
import { SpeakingGuardrailNestController } from "../speaking-guardrail-nest.controller.js";
import { SpeakingGuardrailService } from "../../services/SpeakingGuardrailService.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import { RequireAuthGuard } from "../../../../nest/guards/require-auth.guard.js";
import { ReleaseFlagEvaluator, ReleaseFlagGuard } from "../../../release-flags/index.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

const LOG_RESPONSE = {
  id: "r1",
  clientLogId: "c-1",
  sessionType: "external",
  durationMinutes: 30,
  completedAt: "2026-12-14T07:00:00.000Z",
  isoWeekKey: "2026-W51",
  replayed: false,
};

const validBody = () => ({
  clientLogId: "c-1",
  sessionType: "external",
  durationMinutes: 30,
  completedAt: new Date(Date.now() - 60_000).toISOString(),
});

describe("SpeakingGuardrailNestController (Epic 37 / Story 37-2)", () => {
  let app: INestApplication;
  const service = {
    getStatus: vi.fn(),
    log: vi.fn(),
    setTarget: vi.fn(),
    markWords: vi.fn(),
  };
  const jwt = { verifyAccessToken: vi.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [SpeakingGuardrailNestController],
      providers: [
        { provide: SpeakingGuardrailService, useValue: service },
        { provide: JwtService, useValue: jwt },
        // Every flag is OFF: the speaking routes must answer anyway.
        { provide: ReleaseFlagEvaluator, useValue: { isEnabled: async () => false } },
        RequireAuthGuard,
        ReleaseFlagGuard,
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new AppExceptionFilter());
    app.use((req: { userId?: string }, _res: unknown, next: () => void) => {
      req.userId = "user-1";
      next();
    });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("declares RequireAuthGuard on the controller and the four paths match ROUTE_PATTERNS", () => {
    const guards = Reflect.getMetadata(GUARDS_METADATA, SpeakingGuardrailNestController);
    expect(guards).toContain(RequireAuthGuard);
    expect(guards).not.toContain(ReleaseFlagGuard);
    expect(ROUTE_PATTERNS.speakingStatus).toBe("/v1/speaking/status");
    expect(ROUTE_PATTERNS.speakingLog).toBe("/v1/speaking/log");
    expect(ROUTE_PATTERNS.speakingTarget).toBe("/v1/speaking/target");
    expect(ROUTE_PATTERNS.speakingWords).toBe("/v1/speaking/words");
  });

  it("rejects unauthenticated requests with the guard envelope", async () => {
    const res = await request(app.getHttpServer()).get("/v1/speaking/status");
    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_REQUIRED");
    expect(service.getStatus).not.toHaveBeenCalled();
  });

  it("POST /words answers 401 without sign-in", async () => {
    const res = await request(app.getHttpServer())
      .post("/v1/speaking/words")
      .send({ promptId: "ask-name", action: "heard" });
    expect(res.status).toBe(401);
    expect(service.markWords).not.toHaveBeenCalled();
  });

  describe("authenticated", () => {
    beforeEach(() => {
      jwt.verifyAccessToken.mockReturnValue({ userId: "user-1", email: "a@b.c" });
    });
    const auth = (r: request.Test) => r.set("Authorization", "Bearer token");

    it("POST /words passes the server's own prompt to the service", async () => {
      const response = { promptId: "ask-name", action: "heard", wordIds: ["w_00271"] };
      service.markWords.mockResolvedValue(response);
      const res = await auth(request(app.getHttpServer()).post("/v1/speaking/words")).send({
        promptId: "ask-name",
        action: "heard",
        wordIds: ["w_client"],
      });
      expect(res.status).toBe(200);
      expect(res.body).toEqual(response);
      const [userId, input] = service.markWords.mock.calls[0];
      expect(userId).toBe("user-1");
      expect(input.action).toBe("heard");
      expect(input.prompt.wordIds).toEqual(["w_00271", "w_00176", "w_00328", "w_00245"]);
    });

    it.each([
      { promptId: "nope", action: "heard" },
      { promptId: "ask-name", action: "seen" },
      { action: "said" },
      { promptId: "ask-name" },
      [],
    ])("POST /words rejects %j with 400", async (body) => {
      const res = await auth(request(app.getHttpServer()).post("/v1/speaking/words")).send(body);
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        code: "VALIDATION_ERROR",
        message: "Failed to save speaking words",
      });
      expect(service.markWords).not.toHaveBeenCalled();
    });

    it("POST /words failure -> 500 SAVE_FAILED envelope", async () => {
      service.markWords.mockRejectedValue(new Error("db down"));
      const res = await auth(request(app.getHttpServer()).post("/v1/speaking/words")).send({
        promptId: "ask-name",
        action: "said",
      });
      expect(res.status).toBe(500);
      expect(res.body).toMatchObject({
        code: "SAVE_FAILED",
        message: "Failed to save speaking words",
      });
    });

    it("GET /status returns the service status", async () => {
      const status = { isoWeekKey: "2026-W51", weekMinutes: 0, targetMinutes: 60 };
      service.getStatus.mockResolvedValue(status);
      const res = await auth(request(app.getHttpServer()).get("/v1/speaking/status"));
      expect(res.status).toBe(200);
      expect(res.body).toEqual(status);
      expect(service.getStatus).toHaveBeenCalledWith("user-1");
    });

    it("GET /status failure -> 500 LOAD_FAILED envelope", async () => {
      service.getStatus.mockRejectedValue(new Error("db down"));
      const res = await auth(request(app.getHttpServer()).get("/v1/speaking/status"));
      expect(res.status).toBe(500);
      expect(res.body).toMatchObject({
        code: "LOAD_FAILED",
        message: "Failed to load speaking status",
      });
      expect(res.body.requestId).toBeDefined();
    });

    it("POST /log passes validated input and returns the row", async () => {
      service.log.mockResolvedValue(LOG_RESPONSE);
      const res = await auth(request(app.getHttpServer()).post("/v1/speaking/log")).send(
        validBody(),
      );
      expect(res.status).toBe(200);
      expect(res.body).toEqual(LOG_RESPONSE);
      expect(service.log).toHaveBeenCalledWith(
        "user-1",
        expect.objectContaining({ clientLogId: "c-1", durationMinutes: 30 }),
      );
    });

    it.each([5, 7])("POST /log accepts a prompt of %i minutes", async (durationMinutes) => {
      service.log.mockResolvedValue({ ...LOG_RESPONSE, sessionType: "prompt", durationMinutes });
      const res = await auth(request(app.getHttpServer()).post("/v1/speaking/log")).send({
        ...validBody(),
        sessionType: "prompt",
        durationMinutes,
      });
      expect(res.status).toBe(200);
      expect(service.log).toHaveBeenCalledWith(
        "user-1",
        expect.objectContaining({ sessionType: "prompt", durationMinutes }),
      );
    });

    it("PUT /target answers 400 for 59 and 200 for 60 with the real target rule", async () => {
      const repository = { upsertTargetMinutes: vi.fn(async (_u: string, m: number) => m) };
      const real = new SpeakingGuardrailService(repository as never, {} as never);
      service.setTarget.mockImplementation((userId: string, body: { targetMinutes: number }) =>
        real.setTarget(userId, body),
      );
      const put = (targetMinutes: number) =>
        auth(request(app.getHttpServer()).put("/v1/speaking/target")).send({ targetMinutes });

      expect((await put(59)).status).toBe(400);
      expect(repository.upsertTargetMinutes).not.toHaveBeenCalled();
      const ok = await put(60);
      expect(ok.status).toBe(200);
      expect(ok.body).toEqual({ targetMinutes: 60 });
    });

    it("POST /log replay returns success with replayed true", async () => {
      service.log.mockResolvedValue({ ...LOG_RESPONSE, replayed: true });
      const res = await auth(request(app.getHttpServer()).post("/v1/speaking/log")).send(
        validBody(),
      );
      expect(res.status).toBe(200);
      expect(res.body.replayed).toBe(true);
    });

    it.each([
      ["duration 241", { durationMinutes: 241 }],
      ["prompt 241", { sessionType: "prompt", durationMinutes: 241 }],
      ["future completedAt", { completedAt: new Date(Date.now() + 3_600_000).toISOString() }],
      ["missing clientLogId", { clientLogId: undefined }],
    ])("POST /log %s -> 400 VALIDATION_ERROR", async (_name, patch) => {
      const res = await auth(request(app.getHttpServer()).post("/v1/speaking/log")).send({
        ...validBody(),
        ...patch,
      });
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        code: "VALIDATION_ERROR",
        message: "Failed to log speaking session",
      });
      expect(service.log).not.toHaveBeenCalled();
    });

    it("POST /log service failure -> 500 LOG_FAILED", async () => {
      service.log.mockRejectedValue(new Error("db down"));
      const res = await auth(request(app.getHttpServer()).post("/v1/speaking/log")).send(
        validBody(),
      );
      expect(res.status).toBe(500);
      expect(res.body).toMatchObject({
        code: "LOG_FAILED",
        message: "Failed to log speaking session",
      });
    });

    it("PUT /target stores a valid override", async () => {
      service.setTarget.mockResolvedValue(300);
      const res = await auth(request(app.getHttpServer()).put("/v1/speaking/target")).send({
        targetMinutes: 300,
      });
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ targetMinutes: 300 });
    });

    it("PUT /target rejects a service-level bound violation as 400", async () => {
      const { SpeakingValidationError } = await import("../../types/index.js");
      service.setTarget.mockRejectedValue(new SpeakingValidationError("out of range"));
      const res = await auth(request(app.getHttpServer()).put("/v1/speaking/target")).send({
        targetMinutes: 59,
      });
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        code: "VALIDATION_ERROR",
        message: "Failed to update speaking target",
      });
    });

    it("PUT /target rejects a non-number body before the service", async () => {
      const res = await auth(request(app.getHttpServer()).put("/v1/speaking/target")).send({
        targetMinutes: "300",
      });
      expect(res.status).toBe(400);
      expect(service.setTarget).not.toHaveBeenCalled();
    });
  });
});
