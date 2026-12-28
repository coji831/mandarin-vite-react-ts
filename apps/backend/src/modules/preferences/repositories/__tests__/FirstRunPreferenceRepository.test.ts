/**
 * @file apps/backend/src/modules/preferences/repositories/__tests__/FirstRunPreferenceRepository.test.ts
 * @description Column mapping and error wrapping for the first-run skip store (Epic 52 / Story 52-2). Prisma is mocked.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const user = vi.hoisted(() => ({ findUnique: vi.fn(), update: vi.fn() }));

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: { user },
}));

import { FirstRunPreferenceRepository } from "../FirstRunPreferenceRepository.js";

const SKIPPED_AT = new Date("2026-12-28T10:00:00.000Z");

describe("FirstRunPreferenceRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reads only the two skip columns", async () => {
    user.findUnique.mockResolvedValue({ startSkippedAt: SKIPPED_AT, toneCheckSkippedAt: null });
    expect(await new FirstRunPreferenceRepository().find("u1")).toEqual({
      startSkippedAt: SKIPPED_AT,
      toneCheckSkippedAt: null,
    });
    expect(user.findUnique).toHaveBeenCalledWith({
      where: { id: "u1" },
      select: { startSkippedAt: true, toneCheckSkippedAt: true },
    });
  });

  it("reads a missing row as no skips recorded", async () => {
    user.findUnique.mockResolvedValue(null);
    expect(await new FirstRunPreferenceRepository().find("u1")).toEqual({
      startSkippedAt: null,
      toneCheckSkippedAt: null,
    });
  });

  it("sets only the start column for a start step", async () => {
    user.update.mockResolvedValue({ id: "u1" });
    await new FirstRunPreferenceRepository().setSkip("u1", "start", SKIPPED_AT);
    expect(user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { startSkippedAt: SKIPPED_AT },
      select: { id: true },
    });
  });

  it("sets only the tone-check column for a toneCheck step and clears with null", async () => {
    user.update.mockResolvedValue({ id: "u1" });
    await new FirstRunPreferenceRepository().setSkip("u1", "toneCheck", null);
    expect(user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { toneCheckSkippedAt: null },
      select: { id: true },
    });
  });

  it("wraps database failures", async () => {
    user.findUnique.mockRejectedValue(new Error("db"));
    user.update.mockRejectedValue(new Error("db"));
    await expect(new FirstRunPreferenceRepository().find("u1")).rejects.toThrow(
      "Failed to load first-run preference",
    );
    await expect(
      new FirstRunPreferenceRepository().setSkip("u1", "start", SKIPPED_AT),
    ).rejects.toThrow("Failed to save first-run preference");
  });
});
