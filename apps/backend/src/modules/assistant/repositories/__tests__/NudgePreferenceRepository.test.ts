/**
 * @file apps/backend/src/modules/assistant/repositories/__tests__/NudgePreferenceRepository.test.ts
 * @description Row mapping and error wrapping for the nudge preference store (Epic 46 / Story 46-1). Prisma is
 *   mocked; no database is touched.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const nudgePreference = vi.hoisted(() => ({ findUnique: vi.fn(), upsert: vi.fn() }));

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: { nudgePreference },
}));

import { NudgePreferenceRepository } from "../NudgePreferenceRepository.js";

describe("NudgePreferenceRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns null when the learner has no row", async () => {
    nudgePreference.findUnique.mockResolvedValue(null);
    expect(await new NudgePreferenceRepository().find("u1")).toBeNull();
    expect(nudgePreference.findUnique).toHaveBeenCalledWith({
      where: { userId: "u1" },
      select: { optedIn: true, timeZone: true },
    });
  });

  it("maps a stored row", async () => {
    nudgePreference.findUnique.mockResolvedValue({ optedIn: true, timeZone: "Asia/Tokyo" });
    expect(await new NudgePreferenceRepository().find("u1")).toEqual({
      optedIn: true,
      timeZone: "Asia/Tokyo",
    });
  });

  it("creates with a null zone and leaves the stored zone alone when timeZone is omitted", async () => {
    nudgePreference.upsert.mockResolvedValue({ optedIn: true, timeZone: null });
    await new NudgePreferenceRepository().upsert("u1", { optedIn: true });
    expect(nudgePreference.upsert).toHaveBeenCalledWith({
      where: { userId: "u1" },
      create: { userId: "u1", optedIn: true, timeZone: null },
      update: { optedIn: true },
      select: { optedIn: true, timeZone: true },
    });
  });

  it("writes the zone on update when one is sent, including null to clear it", async () => {
    nudgePreference.upsert.mockResolvedValue({ optedIn: false, timeZone: null });
    await new NudgePreferenceRepository().upsert("u1", { optedIn: false, timeZone: null });
    expect(nudgePreference.upsert.mock.calls[0][0].update).toEqual({
      optedIn: false,
      timeZone: null,
    });
  });

  it("wraps database failures", async () => {
    nudgePreference.findUnique.mockRejectedValue(new Error("db"));
    nudgePreference.upsert.mockRejectedValue(new Error("db"));
    await expect(new NudgePreferenceRepository().find("u1")).rejects.toThrow(
      "Failed to load nudge preference",
    );
    await expect(new NudgePreferenceRepository().upsert("u1", { optedIn: true })).rejects.toThrow(
      "Failed to save nudge preference",
    );
  });
});
