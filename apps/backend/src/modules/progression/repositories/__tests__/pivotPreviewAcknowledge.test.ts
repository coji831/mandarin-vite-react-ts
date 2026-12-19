/**
 * @file apps/backend/src/modules/progression/repositories/__tests__/pivotPreviewAcknowledge.test.ts
 * @description Epic 40 / Story 40-6: the pivot-preview acknowledgment write is set-once.
 * The repository's `updateMany` predicate only matches rows whose timestamp is still null,
 * so a repeat call writes nothing and the first acknowledgment time is kept. Prisma is mocked.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";

const mockPrisma = {
  phaseGate: {
    updateMany: vi.fn(),
  },
};

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: mockPrisma,
}));

const { ProgressionRepository } = await import("../ProgressionRepository.js");

describe("ProgressionRepository.acknowledgePivotPreview (Epic 40 / Story 40-6)", () => {
  let repository: InstanceType<typeof ProgressionRepository>;
  const at = new Date("2026-12-20T10:00:00Z");

  beforeEach(() => {
    repository = new ProgressionRepository();
    vi.clearAllMocks();
  });

  it("sets the timestamp only where it is still null (set-once predicate)", async () => {
    mockPrisma.phaseGate.updateMany.mockResolvedValue({ count: 1 });

    const count = await repository.acknowledgePivotPreview("user-1", at);

    expect(mockPrisma.phaseGate.updateMany).toHaveBeenCalledWith({
      where: { userId: "user-1", pivotPreviewAcknowledgedAt: null },
      data: { pivotPreviewAcknowledgedAt: at },
    });
    expect(count).toBe(1);
  });

  it("a repeat acknowledgment matches no row and reports 0 (idempotent, first time kept)", async () => {
    mockPrisma.phaseGate.updateMany.mockResolvedValue({ count: 0 });

    const count = await repository.acknowledgePivotPreview(
      "user-1",
      new Date("2026-12-21T00:00:00Z"),
    );

    expect(count).toBe(0);
    expect(mockPrisma.phaseGate.updateMany.mock.calls[0][0].where).toEqual({
      userId: "user-1",
      pivotPreviewAcknowledgedAt: null,
    });
  });
});
