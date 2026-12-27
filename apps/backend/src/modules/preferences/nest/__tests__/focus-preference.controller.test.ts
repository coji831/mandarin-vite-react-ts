/**
 * @file apps/backend/src/modules/preferences/nest/__tests__/focus-preference.controller.test.ts
 * @description Controller tests for `GET` and `PUT /v1/preferences/focus` (Epic 51 / Story 51-1): the `{ success, data }`
 *   envelope, the invalid-body 400, the guest 401 and the guards. The service is a fake.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { BadRequestException, UnauthorizedException } from "@nestjs/common";
import type { Request } from "express";
import { RequireAuthGuard } from "../../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../../nest/guards/deny-admin-study-write.guard.js";
import { FocusPreferenceNestController } from "../focus-preference-nest.controller.js";
import type { FocusPreferenceService } from "../../services/FocusPreferenceService.js";

const GUARDS_METADATA = "__guards__";

function authed(userId: string): Request {
  return { userId, headers: {}, cookies: {} } as unknown as Request;
}
function guest(): Request {
  return { headers: {}, cookies: {} } as unknown as Request;
}

describe("FocusPreferenceNestController (Story 51-1)", () => {
  let get: ReturnType<typeof vi.fn>;
  let set: ReturnType<typeof vi.fn>;
  let controller: FocusPreferenceNestController;

  beforeEach(() => {
    get = vi.fn();
    set = vi.fn();
    controller = new FocusPreferenceNestController({
      get,
      set,
    } as unknown as FocusPreferenceService);
  });

  it("GET returns the { success, data } envelope for the caller", async () => {
    get.mockResolvedValueOnce({ focus: "everyday" });
    expect(await controller.get(authed("u1"))).toEqual({
      success: true,
      data: { focus: "everyday" },
    });
    expect(get).toHaveBeenCalledWith("u1");
  });

  it("PUT saves a valid focus and returns it", async () => {
    set.mockResolvedValueOnce({ focus: "hsk" });
    expect(await controller.put({ focus: "hsk" }, authed("u1"))).toEqual({
      success: true,
      data: { focus: "hsk" },
    });
    expect(set).toHaveBeenCalledWith("u1", "hsk");
  });

  it.each([
    null,
    [],
    "hsk",
    {},
    { focus: "HSK" },
    { focus: null },
    { focus: "mock" },
    { focus: "hsk", extra: 1 },
  ])("PUT returns 400 for body %j and writes nothing", async (body) => {
    const error = await controller.put(body, authed("u1")).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toMatchObject({
      code: "VALIDATION_ERROR",
      message: expect.stringMatching(/^Failed to save focus preference: /),
    });
    expect(set).not.toHaveBeenCalled();
  });

  it("returns 401 AUTH_REQUIRED when no user id is on the request", async () => {
    const expected = { response: { code: "AUTH_REQUIRED" } };
    await expect(controller.get(guest())).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(controller.put({ focus: "hsk" }, guest())).rejects.toMatchObject(expected);
    expect(get).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
  });

  it("maps a service failure to a 500 with a Failed-to message", async () => {
    get.mockRejectedValueOnce(new Error("db"));
    set.mockRejectedValueOnce(new Error("db"));
    await expect(controller.get(authed("u1"))).rejects.toMatchObject({
      response: { code: "LOAD_ERROR", message: "Failed to load focus preference" },
    });
    await expect(controller.put({ focus: "hsk" }, authed("u1"))).rejects.toMatchObject({
      response: { code: "INTERNAL_ERROR", message: "Failed to save focus preference" },
    });
  });

  it("guards GET with RequireAuthGuard and PUT with RequireAuthGuard then DenyAdminStudyWriteGuard", () => {
    const proto = FocusPreferenceNestController.prototype;
    expect(Reflect.getMetadata(GUARDS_METADATA, proto.get)).toEqual([RequireAuthGuard]);
    expect(Reflect.getMetadata(GUARDS_METADATA, proto.put)).toEqual([
      RequireAuthGuard,
      DenyAdminStudyWriteGuard,
    ]);
  });
});
