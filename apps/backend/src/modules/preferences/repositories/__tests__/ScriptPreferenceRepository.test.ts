/**
 * @file apps/backend/src/modules/preferences/repositories/__tests__/ScriptPreferenceRepository.test.ts
 * @description Column mapping and error wrapping for the script preference store (Story 49-2). Prisma is mocked.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const user = vi.hoisted(() => ({ findUnique: vi.fn(), update: vi.fn() }));

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: { user },
}));

import { ScriptPreferenceRepository } from "../ScriptPreferenceRepository.js";

describe("ScriptPreferenceRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reads only the scriptPreference column", async () => {
    user.findUnique.mockResolvedValue({ scriptPreference: "traditional" });
    expect(await new ScriptPreferenceRepository().find("u1")).toBe("traditional");
    expect(user.findUnique).toHaveBeenCalledWith({
      where: { id: "u1" },
      select: { scriptPreference: true },
    });
  });

  it.each([null, { scriptPreference: null }])("reads %j as nothing stored", async (row) => {
    user.findUnique.mockResolvedValue(row);
    expect(await new ScriptPreferenceRepository().find("u1")).toBeNull();
  });

  it("updates the column for that user only", async () => {
    user.update.mockResolvedValue({ id: "u1" });
    await new ScriptPreferenceRepository().save("u1", "simplified");
    expect(user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { scriptPreference: "simplified" },
      select: { id: true },
    });
  });

  it("wraps database failures", async () => {
    user.findUnique.mockRejectedValue(new Error("db"));
    user.update.mockRejectedValue(new Error("db"));
    await expect(new ScriptPreferenceRepository().find("u1")).rejects.toThrow(
      "Failed to load script preference",
    );
    await expect(new ScriptPreferenceRepository().save("u1", "traditional")).rejects.toThrow(
      "Failed to save script preference",
    );
  });
});
