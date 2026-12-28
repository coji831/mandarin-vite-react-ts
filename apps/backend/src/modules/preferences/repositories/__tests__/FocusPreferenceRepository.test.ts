/**
 * @file apps/backend/src/modules/preferences/repositories/__tests__/FocusPreferenceRepository.test.ts
 * @description Column mapping and error wrapping for the focus store (Epic 51 / Story 51-1). Prisma is mocked.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const user = vi.hoisted(() => ({ findUnique: vi.fn(), update: vi.fn() }));

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: { user },
}));

import { FocusPreferenceRepository } from "../FocusPreferenceRepository.js";

describe("FocusPreferenceRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reads only the focusPreference column", async () => {
    user.findUnique.mockResolvedValue({ focusPreference: "hsk" });
    expect(await new FocusPreferenceRepository().find("u1")).toBe("hsk");
    expect(user.findUnique).toHaveBeenCalledWith({
      where: { id: "u1" },
      select: { focusPreference: true },
    });
  });

  it.each([null, { focusPreference: null }])("reads %j as nothing stored", async (row) => {
    user.findUnique.mockResolvedValue(row);
    expect(await new FocusPreferenceRepository().find("u1")).toBeNull();
  });

  it("updates the column for that user only", async () => {
    user.update.mockResolvedValue({ id: "u1" });
    await new FocusPreferenceRepository().save("u1", "everyday");
    expect(user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { focusPreference: "everyday", startSkippedAt: null, toneCheckSkippedAt: null },
      select: { id: true },
    });
  });

  it("wraps database failures", async () => {
    user.findUnique.mockRejectedValue(new Error("db"));
    user.update.mockRejectedValue(new Error("db"));
    await expect(new FocusPreferenceRepository().find("u1")).rejects.toThrow(
      "Failed to load focus preference",
    );
    await expect(new FocusPreferenceRepository().save("u1", "hsk")).rejects.toThrow(
      "Failed to save focus preference",
    );
  });
});
