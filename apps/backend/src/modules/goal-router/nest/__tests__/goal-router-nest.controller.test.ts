/**
 * @file apps/backend/src/modules/goal-router/nest/__tests__/goal-router-nest.controller.test.ts
 * @description Unit + hermetic HTTP tests for `GoalRouterNestController`
 *   (Epic 30 / Story 30-3): the `POST /v1/goal-router/decisions` route under
 *   `RequireAuthGuard`, its validation envelope, guest rejection and the
 *   `UPDATE_FAILED` failure envelope.
 */
import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from "vitest";
import { BadRequestException, InternalServerErrorException } from "@nestjs/common";
import type { Request } from "express";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { GoalAnswerValidationIssue } from "@mandarin/shared-constants";
import { GoalRouterNestController } from "../goal-router-nest.controller.js";
import { GoalRouterService } from "../../services/GoalRouterService.js";
import { LoopPreviewService } from "../../services/LoopPreviewService.js";
import { FastCasualLoopPreviewProvider } from "../../providers/FastCasualLoopPreviewProvider.js";
import { StandardHskLoopPreviewProvider } from "../../providers/StandardHskLoopPreviewProvider.js";
import { GoalAnswersValidationError } from "../../types/index.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import { RequireAuthGuard } from "../../../../nest/guards/require-auth.guard.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  })),
}));

function makeReq(overrides: Record<string, unknown> = {}): Request {
  return {
    userId: "user-1",
    body: {},
    query: {},
    params: {},
    headers: {},
    ...overrides,
  } as unknown as Request;
}

const VALID_BODY = { objective: "certification", horizon: "3_to_6m", handwriting: "some" };

const DECISION_RESPONSE = {
  track: "standard_hsk",
  previousTrack: null,
  changed: true,
  weeklyStudyHours: 5,
  syllabusPreference: "2025",
  goalObjective: "certification",
  historyEntryCreated: true,
};

describe("GoalRouterNestController (Epic 30 / Story 30-3)", () => {
  let goalRouterService: { decideForUser: ReturnType<typeof vi.fn> };
  let loopPreviewService: { getPreview: ReturnType<typeof vi.fn> };
  let controller: GoalRouterNestController;

  beforeEach(() => {
    goalRouterService = { decideForUser: vi.fn().mockResolvedValue(DECISION_RESPONSE) };
    loopPreviewService = {
      getPreview: vi.fn().mockResolvedValue({ standardHsk: null, fastCasual: null }),
    };
    controller = new GoalRouterNestController(
      goalRouterService as never,
      loopPreviewService as never,
    );
  });

  it("delegates the authenticated userId and raw body to the service", async () => {
    const body = { ...VALID_BODY, track: "fast_casual" };
    const req = makeReq();

    const result = await controller.decide(body, req);

    expect(result).toEqual(DECISION_RESPONSE);
    expect(goalRouterService.decideForUser).toHaveBeenCalledWith("user-1", body);
  });

  it("maps GoalAnswersValidationError to the 400 VALIDATION_ERROR contract", async () => {
    const issue: GoalAnswerValidationIssue = { field: "objective", message: "invalid objective" };
    goalRouterService.decideForUser.mockRejectedValue(new GoalAnswersValidationError([issue]));

    const error = await controller.decide(VALID_BODY, makeReq()).then(
      () => {
        throw new Error("expected rejection");
      },
      (err: unknown) => err,
    );

    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getStatus()).toBe(400);
    expect((error as BadRequestException).getResponse()).toEqual({
      code: "VALIDATION_ERROR",
      message: "Failed to validate goal answers",
    });
  });

  it("maps an unexpected service failure to the 500 UPDATE_FAILED contract", async () => {
    goalRouterService.decideForUser.mockRejectedValue(new Error("db down"));

    const error = await controller.decide(VALID_BODY, makeReq()).then(
      () => {
        throw new Error("expected rejection");
      },
      (err: unknown) => err,
    );

    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect((error as InternalServerErrorException).getStatus()).toBe(500);
    expect((error as InternalServerErrorException).getResponse()).toEqual({
      code: "UPDATE_FAILED",
      message: "Failed to update learner track",
    });
  });
});

describe("GoalRouterNestController preview (Epic 35 / Story 35-13)", () => {
  let goalRouterService: { decideForUser: ReturnType<typeof vi.fn> };
  let loopPreviewService: { getPreview: ReturnType<typeof vi.fn> };
  let controller: GoalRouterNestController;

  const PREVIEW_RESPONSE = {
    standardHsk: {
      track: "standard_hsk",
      title: "Standard HSK Loop",
      summary: "summary",
      composition: [],
      sampleItems: [],
    },
    fastCasual: null,
  };

  beforeEach(() => {
    goalRouterService = { decideForUser: vi.fn() };
    loopPreviewService = { getPreview: vi.fn().mockResolvedValue(PREVIEW_RESPONSE) };
    controller = new GoalRouterNestController(
      goalRouterService as never,
      loopPreviewService as never,
    );
  });

  it("delegates GET preview to LoopPreviewService and returns the slot-mapped response", async () => {
    const result = await controller.getPreview();

    expect(result).toBe(PREVIEW_RESPONSE);
    expect(loopPreviewService.getPreview).toHaveBeenCalledTimes(1);
    expect(goalRouterService.decideForUser).not.toHaveBeenCalled();
  });

  it("maps a provider failure to the 500 LOAD_FAILED contract", async () => {
    loopPreviewService.getPreview.mockRejectedValue(new Error("provider down"));

    const error = await controller.getPreview().then(
      () => {
        throw new Error("expected rejection");
      },
      (err: unknown) => err,
    );

    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect((error as InternalServerErrorException).getStatus()).toBe(500);
    expect((error as InternalServerErrorException).getResponse()).toEqual({
      code: "LOAD_FAILED",
      message: "Failed to load loop preview",
    });
  });
});

describe("POST /v1/goal-router/decisions HTTP contract (hermetic)", () => {
  let app: INestApplication;
  const verifyAccessToken = vi.fn();
  const setTrack = vi.fn();
  const activityRecord = vi.fn();
  const previewProvider = new StandardHskLoopPreviewProvider();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [GoalRouterNestController],
      providers: [
        {
          provide: GoalRouterService,
          useFactory: () =>
            new GoalRouterService({ setTrack } as never, { record: activityRecord } as never),
        },
        {
          provide: LoopPreviewService,
          useFactory: () =>
            new LoopPreviewService({ standardHsk: previewProvider, fastCasual: null }),
        },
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
    setTrack.mockResolvedValue({
      changed: true,
      track: "standard_hsk",
      previousTrack: null,
    });
  });

  function expectEnvelope(
    res: request.Response,
    status: number,
    code: string,
    message: string,
  ): void {
    expect(res.status).toBe(status);
    expect(res.body).toEqual(
      expect.objectContaining({ code, message, requestId: expect.any(String) }),
    );
    expect(Object.keys(res.body).sort()).toEqual(["code", "message", "requestId"]);
  }

  it("guest without a token gets 401 AUTH_REQUIRED and no write happens", async () => {
    const res = await request(app.getHttpServer())
      .post("/v1/goal-router/decisions")
      .send(VALID_BODY);

    expectEnvelope(res, 401, "AUTH_REQUIRED", "Please sign in to access this feature");
    expect(setTrack).not.toHaveBeenCalled();
  });

  it("invalid token gets 403 INVALID_TOKEN and no write happens", async () => {
    verifyAccessToken.mockImplementation(() => {
      throw new Error("bad token");
    });

    const res = await request(app.getHttpServer())
      .post("/v1/goal-router/decisions")
      .set("Authorization", "Bearer bad-token")
      .send(VALID_BODY);

    expectEnvelope(res, 403, "INVALID_TOKEN", "Invalid access token");
    expect(setTrack).not.toHaveBeenCalled();
  });

  it("invalid goal answers get 400 VALIDATION_ERROR before any write", async () => {
    verifyAccessToken.mockReturnValue({ userId: "user-1" });

    const res = await request(app.getHttpServer())
      .post("/v1/goal-router/decisions")
      .set("Authorization", "Bearer valid-token")
      .send({ objective: "fluency", horizon: "open", handwriting: "some" });

    expectEnvelope(res, 400, "VALIDATION_ERROR", "Failed to validate goal answers");
    expect(setTrack).not.toHaveBeenCalled();
    expect(activityRecord).not.toHaveBeenCalled();
  });

  it("valid registered request returns the authoritative 200 decision", async () => {
    verifyAccessToken.mockReturnValue({ userId: "user-1" });

    const res = await request(app.getHttpServer())
      .post("/v1/goal-router/decisions")
      .set("Authorization", "Bearer valid-token")
      .send(VALID_BODY);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(DECISION_RESPONSE);
    expect(setTrack).toHaveBeenCalledWith("user-1", "standard_hsk", "goal_router", {
      weeklyStudyHours: 5,
      syllabusPreference: "2025",
      goalObjective: "certification",
      goalHorizon: "3_to_6m",
      handwritingTolerance: "some",
    });
    expect(activityRecord).toHaveBeenCalledWith("user-1", {
      type: "track_selected",
      payload: {
        track: "standard_hsk",
        previousTrack: null,
        changed: true,
        source: "goal_router",
      },
    });
  });

  it("a write failure returns 500 UPDATE_FAILED", async () => {
    verifyAccessToken.mockReturnValue({ userId: "user-1" });
    setTrack.mockRejectedValue(new Error("db down"));

    const res = await request(app.getHttpServer())
      .post("/v1/goal-router/decisions")
      .set("Authorization", "Bearer valid-token")
      .send(VALID_BODY);

    expectEnvelope(res, 500, "UPDATE_FAILED", "Failed to update learner track");
    expect(activityRecord).not.toHaveBeenCalled();
  });
});

describe("GET /v1/goal-router/preview HTTP contract (hermetic, Story 35-13)", () => {
  let app: INestApplication;
  const previewProvider = new StandardHskLoopPreviewProvider();
  const fastCasualProvider = new FastCasualLoopPreviewProvider();
  const setTrack = vi.fn();
  const activityRecord = vi.fn();
  const verifyAccessToken = vi.fn();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [GoalRouterNestController],
      providers: [
        {
          provide: GoalRouterService,
          useFactory: () =>
            new GoalRouterService({ setTrack } as never, { record: activityRecord } as never),
        },
        {
          provide: LoopPreviewService,
          useFactory: () =>
            new LoopPreviewService({
              standardHsk: previewProvider,
              fastCasual: fastCasualProvider,
            }),
        },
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
  });

  it("is public (no auth) and returns 200 with both real previews and writes nothing", async () => {
    const res = await request(app.getHttpServer()).get("/v1/goal-router/preview");

    expect(res.status).toBe(200);
    expect(res.body.fastCasual).toMatchObject({
      track: "fast_casual",
      title: "Fast Casual Loop",
    });
    expect(res.body.fastCasual.composition).toHaveLength(3);
    expect(res.body.fastCasual.composition[2]).toEqual({
      skillMode: "writing",
      min: 0,
      max: 0,
    });
    expect(res.body.standardHsk).toMatchObject({
      track: "standard_hsk",
      title: "Standard HSK Loop",
    });
    expect(res.body.standardHsk.composition).toHaveLength(3);
    expect(res.body.standardHsk.sampleItems.length).toBeGreaterThanOrEqual(4);
    expect(res.body.standardHsk.sampleItems.length).toBeLessThanOrEqual(6);
    expect(setTrack).not.toHaveBeenCalled();
    expect(activityRecord).not.toHaveBeenCalled();
  });

  it("a provider failure returns the 500 LOAD_FAILED envelope", async () => {
    const spy = vi
      .spyOn(previewProvider, "getPreview")
      .mockRejectedValueOnce(new Error("provider down"));
    try {
      const res = await request(app.getHttpServer()).get("/v1/goal-router/preview");

      expect(res.status).toBe(500);
      expect(res.body).toEqual(
        expect.objectContaining({
          code: "LOAD_FAILED",
          message: "Failed to load loop preview",
          requestId: expect.any(String),
        }),
      );
      expect(Object.keys(res.body).sort()).toEqual(["code", "message", "requestId"]);
    } finally {
      spy.mockRestore();
    }
  });
});
