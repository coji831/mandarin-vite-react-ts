/**
 * @file apps/backend/src/modules/preferences/nest/__tests__/first-run-preference.controller.test.ts
 * @description Epic 52 / Story 52-2: controller unit tests for `GET` and `PUT /v1/preferences/first-run` (plain-object
 *   response, body validation, guest 401, the guard chain and the failure envelopes). The service is a fake.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  BadRequestException,
  InternalServerErrorException,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { RequireAuthGuard } from "../../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../../nest/guards/deny-admin-study-write.guard.js";
import { FirstRunPreferenceNestController } from "../first-run-preference-nest.controller.js";
import type { FirstRunPreferenceService } from "../../services/FirstRunPreferenceService.js";

const GUARDS_METADATA = "__guards__";

function authed(userId: string): Request {
  return { userId, headers: {}, cookies: {} } as unknown as Request;
}
function guest(): Request {
  return { headers: {}, cookies: {} } as unknown as Request;
}

describe("FirstRunPreferenceNestController (Story 52-2)", () => {
  let get: ReturnType<typeof vi.fn>;
  let set: ReturnType<typeof vi.fn>;
  let controller: FirstRunPreferenceNestController;

  beforeEach(() => {
    get = vi.fn();
    set = vi.fn();
    controller = new FirstRunPreferenceNestController({
      get,
      set,
    } as unknown as FirstRunPreferenceService);
  });

  it("GET returns the plain { startSkipped, toneCheckSkipped } state for the caller", async () => {
    get.mockResolvedValueOnce({ startSkipped: true, toneCheckSkipped: false });
    expect(await controller.get(authed("u1"))).toEqual({
      startSkipped: true,
      toneCheckSkipped: false,
    });
    expect(get).toHaveBeenCalledWith("u1");
  });

  it("PUT passes a valid update through and returns the stored state", async () => {
    set.mockResolvedValueOnce({ startSkipped: true, toneCheckSkipped: false });
    expect(await controller.put({ step: "start", skipped: true }, authed("u1"))).toEqual({
      startSkipped: true,
      toneCheckSkipped: false,
    });
    expect(set).toHaveBeenCalledWith("u1", { step: "start", skipped: true });
  });

  it.each([
    null,
    [],
    "start",
    {},
    { step: "start" },
    { skipped: true },
    { step: "mock", skipped: true },
    { step: "start", skipped: "yes" },
    { step: "start", skipped: 1 },
    { step: "start", skipped: true, extra: 1 },
  ])("PUT returns 400 for body %j and writes nothing", async (body) => {
    const error = await controller.put(body, authed("u1")).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toMatchObject({
      code: "VALIDATION_ERROR",
      message: expect.stringMatching(/^Failed to save first-run preference: /),
    });
    expect(set).not.toHaveBeenCalled();
  });

  it("returns 401 AUTH_REQUIRED when no user id is on the request", async () => {
    await expect(controller.get(guest())).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(controller.put({ step: "start", skipped: true }, guest())).rejects.toMatchObject({
      response: { code: "AUTH_REQUIRED" },
    });
    expect(get).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
  });

  it("maps service failures to 500 envelopes with Failed-to messages", async () => {
    get.mockRejectedValueOnce(new Error("db"));
    set.mockRejectedValueOnce(new Error("db"));
    const loadError = await controller.get(authed("u1")).catch((err: unknown) => err);
    expect(loadError).toBeInstanceOf(InternalServerErrorException);
    expect((loadError as InternalServerErrorException).getResponse()).toEqual({
      code: "LOAD_ERROR",
      message: "Failed to load first-run preference",
    });
    const saveError = await controller
      .put({ step: "start", skipped: true }, authed("u1"))
      .catch((err: unknown) => err);
    expect((saveError as InternalServerErrorException).getResponse()).toEqual({
      code: "INTERNAL_ERROR",
      message: "Failed to save first-run preference",
    });
  });

  it("guards GET with RequireAuthGuard and PUT with RequireAuthGuard then DenyAdminStudyWriteGuard", () => {
    const proto = FirstRunPreferenceNestController.prototype;
    expect(Reflect.getMetadata(GUARDS_METADATA, proto.get)).toEqual([RequireAuthGuard]);
    expect(Reflect.getMetadata(GUARDS_METADATA, proto.put)).toEqual([
      RequireAuthGuard,
      DenyAdminStudyWriteGuard,
    ]);
  });
});
