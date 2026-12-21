/**
 * @file apps/backend/src/modules/activity/__tests__/activity-candidate-users.test.ts
 * @description Epic 45 / Story 45-05: the candidate read for the fitting batch driver
 *   (`listUserIdsWithCountAtLeast`). Asserts the floor and window are bound as parameters, the
 *   result maps to user ids, and a non-positive floor is rejected before any query.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  queryRaw: vi.fn(),
}));

vi.mock("../../../shared/infrastructure/database/client.js", () => ({
  prisma: {
    $queryRaw: mocks.queryRaw,
  },
}));

import { ActivityEventRepository } from "../repositories/ActivityEventRepository.js";

describe("ActivityEventRepository.listUserIdsWithCountAtLeast (Story 45-05)", () => {
  let repository: ActivityEventRepository;
  const SINCE = new Date("2024-12-21T00:00:00.000Z");

  beforeEach(() => {
    mocks.queryRaw.mockReset().mockResolvedValue([]);
    repository = new ActivityEventRepository();
  });

  it("binds the type, window start and floor as parameters and returns the user ids", async () => {
    mocks.queryRaw.mockResolvedValue([{ userId: "u-a" }, { userId: "u-b" }]);

    const ids = await repository.listUserIdsWithCountAtLeast("review_rating", SINCE, 400);

    expect(ids).toEqual(["u-a", "u-b"]);
    expect(mocks.queryRaw).toHaveBeenCalledTimes(1);
    const [strings, ...values] = mocks.queryRaw.mock.calls[0] as [
      TemplateStringsArray,
      ...unknown[],
    ];
    expect(strings.join("?")).toContain("HAVING COUNT(*) >= ?");
    expect(values).toEqual(["review_rating", SINCE, 400]);
  });

  it("returns no users when no candidate meets the floor", async () => {
    mocks.queryRaw.mockResolvedValue([]);

    await expect(
      repository.listUserIdsWithCountAtLeast("review_rating", SINCE, 400),
    ).resolves.toEqual([]);
  });

  it("rejects a non-positive or non-integer floor before any query", async () => {
    await expect(repository.listUserIdsWithCountAtLeast("review_rating", SINCE, 0)).rejects.toThrow(
      "Failed to list ActivityEvent candidate users",
    );
    await expect(
      repository.listUserIdsWithCountAtLeast("review_rating", SINCE, 1.5),
    ).rejects.toThrow("Failed to list ActivityEvent candidate users");
    expect(mocks.queryRaw).not.toHaveBeenCalled();
  });
});
