/**
 * @file apps/backend/src/modules/assistant/nest/__tests__/nudge-preference.controller.test.ts
 * @description Controller tests for `GET` and `PUT /v1/assistant/nudge-preference` (Epic 46 / Story 46-1): the
 *   `{ success, data }` envelope, the invalid-zone 400, the guest 401 and the required-auth guard. The service is a fake.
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
import { NudgePreferenceNestController } from "../nudge-preference-nest.controller.js";
import type { NudgePreferenceService } from "../../services/NudgePreferenceService.js";

const GUARDS_METADATA = "__guards__";

function authed(userId: string): Request {
  return { userId, headers: {}, cookies: {} } as unknown as Request;
}
function guest(): Request {
  return { headers: {}, cookies: {} } as unknown as Request;
}

describe("NudgePreferenceNestController (Story 46-1)", () => {
  let get: ReturnType<typeof vi.fn>;
  let set: ReturnType<typeof vi.fn>;
  let controller: NudgePreferenceNestController;

  beforeEach(() => {
    get = vi.fn();
    set = vi.fn();
    controller = new NudgePreferenceNestController({
      get,
      set,
    } as unknown as NudgePreferenceService);
  });

  it("GET returns the { success, data } envelope for the caller", async () => {
    get.mockResolvedValueOnce({ optedIn: false, timeZone: null });
    expect(await controller.get(authed("u1"))).toEqual({
      success: true,
      data: { optedIn: false, timeZone: null },
    });
    expect(get).toHaveBeenCalledWith("u1");
  });

  it("PUT saves a valid body and returns the stored preference", async () => {
    set.mockResolvedValueOnce({ optedIn: true, timeZone: "Asia/Ho_Chi_Minh" });
    const result = await controller.put(
      { optedIn: true, timeZone: "Asia/Ho_Chi_Minh" },
      authed("u1"),
    );
    expect(set).toHaveBeenCalledWith("u1", { optedIn: true, timeZone: "Asia/Ho_Chi_Minh" });
    expect(result).toEqual({
      success: true,
      data: { optedIn: true, timeZone: "Asia/Ho_Chi_Minh" },
    });
  });

  it("PUT passes an omitted zone as omitted and a null zone as null", async () => {
    set.mockResolvedValue({ optedIn: false, timeZone: null });
    await controller.put({ optedIn: false }, authed("u1"));
    expect(set).toHaveBeenLastCalledWith("u1", { optedIn: false });
    await controller.put({ optedIn: false, timeZone: null }, authed("u1"));
    expect(set).toHaveBeenLastCalledWith("u1", { optedIn: false, timeZone: null });
  });

  it("PUT returns 400 for an invalid IANA zone and writes nothing", async () => {
    await expect(
      controller.put({ optedIn: true, timeZone: "Mars/Olympus" }, authed("u1")),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      controller.put({ optedIn: true, timeZone: 5 }, authed("u1")),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(set).not.toHaveBeenCalled();
  });

  it.each([null, [], "x", {}, { optedIn: "yes" }, { optedIn: true, extra: 1 }])(
    "PUT returns 400 for body %j",
    async (body) => {
      await expect(controller.put(body, authed("u1"))).rejects.toBeInstanceOf(BadRequestException);
      expect(set).not.toHaveBeenCalled();
    },
  );

  it("returns 401 when no user id is on the request", async () => {
    await expect(controller.get(guest())).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(controller.put({ optedIn: true }, guest())).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(get).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
  });

  it("maps a service failure to a 500 with a Failed-to message", async () => {
    get.mockRejectedValueOnce(new Error("db"));
    set.mockRejectedValueOnce(new Error("db"));
    await expect(controller.get(authed("u1"))).rejects.toMatchObject({
      response: { code: "LOAD_ERROR", message: "Failed to load nudge preference" },
    });
    await expect(controller.put({ optedIn: true }, authed("u1"))).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });

  it("guards the GET handler with RequireAuthGuard and the PUT handler with RequireAuthGuard then DenyAdminStudyWriteGuard", () => {
    const proto = NudgePreferenceNestController.prototype;
    expect(Reflect.getMetadata(GUARDS_METADATA, proto.get)).toEqual([RequireAuthGuard]);
    expect(Reflect.getMetadata(GUARDS_METADATA, proto.put)).toEqual([
      RequireAuthGuard,
      DenyAdminStudyWriteGuard,
    ]);
  });
});
