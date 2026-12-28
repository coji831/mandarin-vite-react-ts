/**
 * @file apps/backend/src/modules/session-run/nest/__tests__/session-run.controller.test.ts
 * @description Story 51-9: the `GET`, `PUT` and `DELETE /v1/session/run` envelopes, the invalid-body 400 that names the
 *   field, the guest 401 and the guards. The service is a fake.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { BadRequestException, UnauthorizedException } from "@nestjs/common";
import type { Request } from "express";
import { RequireAuthGuard } from "../../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../../nest/guards/deny-admin-study-write.guard.js";
import { SessionRunNestController } from "../session-run-nest.controller.js";
import type { SessionRunService } from "../../services/SessionRunService.js";

const GUARDS_METADATA = "__guards__";

function authed(userId: string): Request {
  return { userId, headers: {}, cookies: {} } as unknown as Request;
}
function guest(): Request {
  return { headers: {}, cookies: {} } as unknown as Request;
}

const STATE = {
  items: [
    {
      id: "w1",
      itemId: "w1",
      character: "喜欢",
      pinyin: "xi3 huan5",
      meaning: "to like",
      isNew: false,
      skillDimension: "digital_recognition",
    },
  ],
  reviewed: 0,
  movedUp: 0,
  storiesRead: 0,
  writeIndex: 0,
  newWordsLeft: 120,
};

describe("SessionRunNestController (Story 51-9)", () => {
  let get: ReturnType<typeof vi.fn>;
  let save: ReturnType<typeof vi.fn>;
  let clear: ReturnType<typeof vi.fn>;
  let controller: SessionRunNestController;

  beforeEach(() => {
    get = vi.fn();
    save = vi.fn();
    clear = vi.fn();
    controller = new SessionRunNestController({
      get,
      save,
      clear,
    } as unknown as SessionRunService);
  });

  it("GET returns { run: null } when nothing is saved", async () => {
    get.mockResolvedValueOnce({ run: null });
    expect(await controller.get(authed("u1"))).toEqual({ success: true, data: { run: null } });
    expect(get).toHaveBeenCalledWith("u1");
  });

  it("GET returns the saved position", async () => {
    const run = { itemIndex: 2, step: "read", updatedAt: "2026-12-27T10:00:00.000Z" };
    get.mockResolvedValueOnce({ run });
    expect(await controller.get(authed("u1"))).toEqual({ success: true, data: { run } });
  });

  it("PUT saves a valid position and returns it", async () => {
    const run = { itemIndex: 0, step: "readRated", updatedAt: "2026-12-28T00:00:00.000Z" };
    save.mockResolvedValueOnce({ run });
    expect(
      await controller.put({ itemIndex: 0, step: "readRated", state: STATE }, authed("u1")),
    ).toEqual({
      success: true,
      data: { run },
    });
    expect(save).toHaveBeenCalledWith("u1", { itemIndex: 0, step: "readRated", state: STATE });
  });

  it("DELETE clears the run and returns { run: null }", async () => {
    clear.mockResolvedValueOnce({ run: null });
    expect(await controller.clear(authed("u1"))).toEqual({ success: true, data: { run: null } });
    expect(clear).toHaveBeenCalledWith("u1");
  });

  it.each([
    [{ itemIndex: 0, step: "summary" }, "step must be one of"],
    [{ itemIndex: 0, step: "bogus" }, "step must be one of"],
    [{ itemIndex: 0 }, "step must be one of"],
    [{ itemIndex: -1, step: "front" }, "itemIndex must be an integer from 0 to 999"],
    [{ itemIndex: 1000, step: "front" }, "itemIndex must be an integer from 0 to 999"],
    [{ itemIndex: 1.5, step: "front" }, "itemIndex must be an integer from 0 to 999"],
    [{ itemIndex: "1", step: "front" }, "itemIndex must be an integer from 0 to 999"],
    [{ itemIndex: 0, step: "front", extra: true }, 'unknown field "extra"'],
    [{ itemIndex: 0, step: "front" }, "state is not a valid run state"],
    [{ itemIndex: 0, step: "front", state: { items: [{}] } }, "state is not a valid run state"],
    [["front"], "body must be an object"],
    [null, "body must be an object"],
  ])("PUT rejects %j with a 400 that names the problem", async (body, detail) => {
    const error = await controller.put(body, authed("u1")).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BadRequestException);
    const response = (error as BadRequestException).getResponse() as {
      code: string;
      message: string;
    };
    expect(response.code).toBe("VALIDATION_ERROR");
    expect(response.message.startsWith("Failed to save session run: ")).toBe(true);
    expect(response.message).toContain(detail);
    expect(save).not.toHaveBeenCalled();
  });

  it("a guest gets 401 AUTH_REQUIRED before the handler runs", async () => {
    await expect(controller.get(guest())).rejects.toThrow(UnauthorizedException);
    await expect(controller.clear(guest())).rejects.toThrow(UnauthorizedException);
    await expect(
      controller.put({ itemIndex: 0, step: "front", state: STATE }, guest()),
    ).rejects.toThrow(UnauthorizedException);
    expect(get).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
  });

  it("maps a store failure on GET to LOAD_ERROR", async () => {
    get.mockRejectedValueOnce(new Error("db down"));
    await expect(controller.get(authed("u1"))).rejects.toMatchObject({
      response: { code: "LOAD_ERROR", message: "Failed to load session run" },
    });
  });

  it("maps a store failure on PUT and DELETE to INTERNAL_ERROR", async () => {
    save.mockRejectedValueOnce(new Error("db down"));
    await expect(
      controller.put({ itemIndex: 0, step: "front", state: STATE }, authed("u1")),
    ).rejects.toMatchObject({
      response: { code: "INTERNAL_ERROR", message: "Failed to save session run" },
    });
    clear.mockRejectedValueOnce(new Error("db down"));
    await expect(controller.clear(authed("u1"))).rejects.toMatchObject({
      response: { code: "INTERNAL_ERROR", message: "Failed to clear session run" },
    });
  });

  it("guards the routes with RequireAuthGuard, and the writes also with DenyAdminStudyWriteGuard", () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, SessionRunNestController.prototype.get)).toEqual([
      RequireAuthGuard,
    ]);
    expect(Reflect.getMetadata(GUARDS_METADATA, SessionRunNestController.prototype.put)).toEqual([
      RequireAuthGuard,
      DenyAdminStudyWriteGuard,
    ]);
    expect(Reflect.getMetadata(GUARDS_METADATA, SessionRunNestController.prototype.clear)).toEqual([
      RequireAuthGuard,
      DenyAdminStudyWriteGuard,
    ]);
  });
});
