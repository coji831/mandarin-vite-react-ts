/**
 * @file apps/backend/src/modules/session-run/repositories/__tests__/SessionRunRepository.test.ts
 * @description Story 51-9: column mapping, one row per user and error wrapping for the saved run. Prisma is mocked.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const sessionRun = vi.hoisted(() => ({
  findUnique: vi.fn(),
  upsert: vi.fn(),
  deleteMany: vi.fn(),
}));

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: { sessionRun },
}));

import { SessionRunRepository } from "../SessionRunRepository.js";

const UPDATED = new Date("2026-12-27T10:00:00.000Z");

const STATE = {
  items: [],
  reviewed: 0,
  movedUp: 0,
  storiesRead: 0,
  writeIndex: 0,
  newWordsLeft: 0,
};

describe("SessionRunRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("finds the row by userId and maps updatedAt to ISO text", async () => {
    sessionRun.findUnique.mockResolvedValue({ itemIndex: 3, step: "miss", updatedAt: UPDATED });
    expect(await new SessionRunRepository().find("u1")).toEqual({
      itemIndex: 3,
      step: "miss",
      state: null,
      updatedAt: "2026-12-27T10:00:00.000Z",
    });
    expect(sessionRun.findUnique).toHaveBeenCalledWith({
      where: { userId: "u1" },
      select: { itemIndex: true, step: true, state: true, updatedAt: true },
    });
  });

  it("returns null when no row is saved", async () => {
    sessionRun.findUnique.mockResolvedValue(null);
    expect(await new SessionRunRepository().find("u1")).toBeNull();
  });

  it("upserts the single row for the user", async () => {
    sessionRun.upsert.mockResolvedValue({
      itemIndex: 1,
      step: "read",
      state: STATE,
      updatedAt: UPDATED,
    });
    const saved = await new SessionRunRepository().upsert("u1", {
      itemIndex: 1,
      step: "read",
      state: STATE,
    });
    expect(saved).toEqual({
      itemIndex: 1,
      step: "read",
      state: STATE,
      updatedAt: "2026-12-27T10:00:00.000Z",
    });
    expect(sessionRun.upsert).toHaveBeenCalledWith({
      where: { userId: "u1" },
      create: { userId: "u1", itemIndex: 1, step: "read", state: STATE },
      update: { itemIndex: 1, step: "read", state: STATE },
      select: { itemIndex: true, step: true, state: true, updatedAt: true },
    });
  });

  it("removes the row without failing when none is saved", async () => {
    sessionRun.deleteMany.mockResolvedValue({ count: 0 });
    await expect(new SessionRunRepository().remove("u1")).resolves.toBeUndefined();
    expect(sessionRun.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1" } });
  });

  it.each([
    ["find", (repo: SessionRunRepository) => repo.find("u1"), "Failed to load session run"],
    [
      "upsert",
      (repo: SessionRunRepository) =>
        repo.upsert("u1", { itemIndex: 0, step: "front", state: STATE }),
      "Failed to save session run",
    ],
    ["remove", (repo: SessionRunRepository) => repo.remove("u1"), "Failed to clear session run"],
  ])("wraps a %s failure with a named message", async (_name, call, message) => {
    const cause = new Error("db down");
    sessionRun.findUnique.mockRejectedValue(cause);
    sessionRun.upsert.mockRejectedValue(cause);
    sessionRun.deleteMany.mockRejectedValue(cause);
    const error = await call(new SessionRunRepository()).catch((e: Error) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(message);
    expect((error as Error & { cause?: unknown }).cause).toBe(cause);
  });
});
