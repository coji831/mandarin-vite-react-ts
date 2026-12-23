/**
 * @file apps/backend/src/modules/preferences/nest/__tests__/script-preference.controller.test.ts
 * @description Controller tests for `GET` and `PUT /v1/preferences/script` (Story 49-2): the `{ success, data }`
 *   envelope, the invalid-body 400, the guest 401 and the guards. The service is a fake.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { BadRequestException, UnauthorizedException } from "@nestjs/common";
import type { Request } from "express";
import { RequireAuthGuard } from "../../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../../nest/guards/deny-admin-study-write.guard.js";
import { ScriptPreferenceNestController } from "../script-preference-nest.controller.js";
import type { ScriptPreferenceService } from "../../services/ScriptPreferenceService.js";

const GUARDS_METADATA = "__guards__";

function authed(userId: string): Request {
  return { userId, headers: {}, cookies: {} } as unknown as Request;
}
function guest(): Request {
  return { headers: {}, cookies: {} } as unknown as Request;
}

describe("ScriptPreferenceNestController (Story 49-2)", () => {
  let get: ReturnType<typeof vi.fn>;
  let set: ReturnType<typeof vi.fn>;
  let controller: ScriptPreferenceNestController;

  beforeEach(() => {
    get = vi.fn();
    set = vi.fn();
    controller = new ScriptPreferenceNestController({
      get,
      set,
    } as unknown as ScriptPreferenceService);
  });

  it("GET returns the { success, data } envelope for the caller", async () => {
    get.mockResolvedValueOnce({ script: "simplified" });
    expect(await controller.get(authed("u1"))).toEqual({
      success: true,
      data: { script: "simplified" },
    });
    expect(get).toHaveBeenCalledWith("u1");
  });

  it("PUT saves a valid script and returns it", async () => {
    set.mockResolvedValueOnce({ script: "traditional" });
    expect(await controller.put({ script: "traditional" }, authed("u1"))).toEqual({
      success: true,
      data: { script: "traditional" },
    });
    expect(set).toHaveBeenCalledWith("u1", "traditional");
  });

  it.each([
    null,
    [],
    "traditional",
    {},
    { script: "Traditional" },
    { script: null },
    { script: "traditional", extra: 1 },
  ])("PUT returns 400 for body %j and writes nothing", async (body) => {
    const error = await controller.put(body, authed("u1")).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toMatchObject({
      code: "VALIDATION_ERROR",
      message: expect.stringMatching(/^Failed to save script preference: /),
    });
    expect(set).not.toHaveBeenCalled();
  });

  it("returns 401 AUTH_REQUIRED when no user id is on the request", async () => {
    const expected = { response: { code: "AUTH_REQUIRED" } };
    await expect(controller.get(guest())).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(controller.put({ script: "traditional" }, guest())).rejects.toMatchObject(
      expected,
    );
    expect(get).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
  });

  it("maps a service failure to a 500 with a Failed-to message", async () => {
    get.mockRejectedValueOnce(new Error("db"));
    set.mockRejectedValueOnce(new Error("db"));
    await expect(controller.get(authed("u1"))).rejects.toMatchObject({
      response: { code: "LOAD_ERROR", message: "Failed to load script preference" },
    });
    await expect(controller.put({ script: "traditional" }, authed("u1"))).rejects.toMatchObject({
      response: { code: "INTERNAL_ERROR", message: "Failed to save script preference" },
    });
  });

  it("guards GET with RequireAuthGuard and PUT with RequireAuthGuard then DenyAdminStudyWriteGuard", () => {
    const proto = ScriptPreferenceNestController.prototype;
    expect(Reflect.getMetadata(GUARDS_METADATA, proto.get)).toEqual([RequireAuthGuard]);
    expect(Reflect.getMetadata(GUARDS_METADATA, proto.put)).toEqual([
      RequireAuthGuard,
      DenyAdminStudyWriteGuard,
    ]);
  });
});
