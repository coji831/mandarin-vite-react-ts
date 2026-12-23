/**
 * @file apps/backend/src/modules/release-flags/nest/__tests__/release-flag-admin.controller.test.ts
 * @description Epic 48 / Story 48-4 with 48-2 audit: HTTP tests for `PUT /v1/admin/flags/:flagKey`.
 *   Covers: 401 with no token, 403 for a Learner token (both refused before the handler, so the
 *   service is never called), 400 for every invalid body or flag key (the service is never called,
 *   so no audit row is written), 200 for a valid admin write (the service receives the admin id from
 *   the token and the validated body), and the 500 path when the write fails.
 */
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import {
  FLAG_UPDATE_ERROR_CODE,
  FLAG_UPDATE_ERROR_MESSAGE,
  MAX_COHORT_USER_ID_LENGTH,
  MAX_ROLLOUT_COHORT_SIZE,
  ReleaseFlagAdminController,
  parseFlagKey,
  parseFlagWriteBody,
} from "../release-flag-admin.controller.js";
import { ReleaseFlagAdminService } from "../../services/release-flag-admin.service.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import { AuthGuard } from "../../../../nest/guards/auth-guard.js";
import { AdminGuard, ADMIN_FORBIDDEN_ERROR } from "../../../../nest/guards/admin.guard.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

const verifyAccessToken = vi.fn();
const setFlag = vi.fn();

const ROUTE = "/v1/admin/flags/bridge_enabled";
const ADMIN_ID = "admin-1";
const LEARNER_ID = "learner-1";

describe("PUT /v1/admin/flags/:flagKey (Epic 48 / Story 48-4, audit 48-2)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ReleaseFlagAdminController],
      providers: [
        { provide: ReleaseFlagAdminService, useValue: { setFlag } },
        { provide: JwtService, useValue: { verifyAccessToken } },
        AuthGuard,
        AdminGuard,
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
    verifyAccessToken.mockReset();
    setFlag.mockReset();
    setFlag.mockImplementation(async (input: Record<string, unknown>) => ({
      flagKey: input.flagKey,
      isEnabled: input.isEnabled,
      rolloutCohort: input.rolloutCohort,
    }));
  });

  const send = (
    token: string | undefined,
    body: unknown = { isEnabled: true, rolloutCohort: [] },
  ) => {
    const call = request(app.getHttpServer()).put(ROUTE);
    if (token !== undefined) {
      call.set("Authorization", `Bearer ${token}`);
    }
    return call.send(body as object);
  };

  it("refuses an unauthenticated request with 401 and never writes", async () => {
    const res = await send(undefined);
    expect(res.status).toBe(401);
    expect(res.body.code).toBe("MISSING_TOKEN");
    expect(setFlag).not.toHaveBeenCalled();
  });

  it("refuses a Learner token with 403 and never writes", async () => {
    verifyAccessToken.mockReturnValue({ userId: LEARNER_ID, role: "LEARNER", isAdmin: false });
    const res = await send("learner-token");
    expect(res.status).toBe(403);
    expect(res.body.code).toBe(ADMIN_FORBIDDEN_ERROR.code);
    expect(res.body.message).toBe(ADMIN_FORBIDDEN_ERROR.message);
    expect(setFlag).not.toHaveBeenCalled();
  });

  it("writes the flag for an admin token, with the admin id taken from the token", async () => {
    verifyAccessToken.mockReturnValue({ userId: ADMIN_ID, role: "ADMIN", isAdmin: true });
    const res = await send("admin-token", { isEnabled: true, rolloutCohort: ["learner-a"] });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: { flagKey: "bridge_enabled", isEnabled: true, rolloutCohort: ["learner-a"] },
    });
    expect(setFlag).toHaveBeenCalledWith({
      actorUserId: ADMIN_ID,
      flagKey: "bridge_enabled",
      isEnabled: true,
      rolloutCohort: ["learner-a"],
    });
  });

  it("returns 500 UPDATE_ERROR when the write fails", async () => {
    verifyAccessToken.mockReturnValue({ userId: ADMIN_ID, role: "ADMIN", isAdmin: true });
    setFlag.mockRejectedValueOnce(new Error("connection reset"));
    const res = await send("admin-token");
    expect(res.status).toBe(500);
    expect(res.body.code).toBe(FLAG_UPDATE_ERROR_CODE);
    expect(res.body.message).toBe(FLAG_UPDATE_ERROR_MESSAGE);
  });

  it.each([
    ["an unknown flag key", "/v1/admin/flags/not_a_flag", { isEnabled: true, rolloutCohort: [] }],
    ["a non-object body", ROUTE, "yes"],
    ["an unknown field", ROUTE, { isEnabled: true, rolloutCohort: [], role: "ADMIN" }],
    ["a non-boolean isEnabled", ROUTE, { isEnabled: "true", rolloutCohort: [] }],
    ["a missing rolloutCohort", ROUTE, { isEnabled: true }],
    ["a non-array rolloutCohort", ROUTE, { isEnabled: true, rolloutCohort: "learner-a" }],
    ["a non-string cohort entry", ROUTE, { isEnabled: true, rolloutCohort: [42] }],
    ["an empty cohort entry", ROUTE, { isEnabled: true, rolloutCohort: ["  "] }],
    ["a duplicate cohort entry", ROUTE, { isEnabled: true, rolloutCohort: ["a", "a"] }],
  ])("refuses %s with 400 and never writes", async (_label, path, body) => {
    verifyAccessToken.mockReturnValue({ userId: ADMIN_ID, role: "ADMIN", isAdmin: true });
    const res = await request(app.getHttpServer())
      .put(path)
      .set("Authorization", "Bearer admin-token")
      .send(body as object);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(setFlag).not.toHaveBeenCalled();
  });
});

describe("parseFlagKey and parseFlagWriteBody (Epic 48 / Story 48-4)", () => {
  it("accepts a known release flag key", () => {
    expect(parseFlagKey("month4_pivot_enabled")).toBe("month4_pivot_enabled");
  });

  it("refuses an unknown flag key", () => {
    expect(() => parseFlagKey("made_up_flag")).toThrow(
      "Failed to update release feature flag: flagKey is not a known release flag",
    );
  });

  it("accepts a valid body and copies the cohort", () => {
    const cohort = ["u1", "u2"];
    const parsed = parseFlagWriteBody({ isEnabled: false, rolloutCohort: cohort });
    expect(parsed).toEqual({ isEnabled: false, rolloutCohort: ["u1", "u2"] });
    expect(parsed.rolloutCohort).not.toBe(cohort);
  });

  it("refuses a cohort over the size limit", () => {
    const cohort = Array.from({ length: MAX_ROLLOUT_COHORT_SIZE + 1 }, (_, i) => `u${i}`);
    expect(() => parseFlagWriteBody({ isEnabled: true, rolloutCohort: cohort })).toThrow(
      `rolloutCohort must hold ${MAX_ROLLOUT_COHORT_SIZE} user ids or fewer`,
    );
  });

  it("refuses a cohort entry over the length limit", () => {
    const tooLong = "x".repeat(MAX_COHORT_USER_ID_LENGTH + 1);
    expect(() => parseFlagWriteBody({ isEnabled: true, rolloutCohort: [tooLong] })).toThrow(
      "rolloutCohort entries must be non-empty strings",
    );
  });
});
