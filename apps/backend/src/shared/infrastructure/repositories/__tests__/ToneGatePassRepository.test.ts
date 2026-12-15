/**
 * @file apps/backend/src/shared/infrastructure/repositories/__tests__/ToneGatePassRepository.test.ts
 * @description Unit tests for ToneGatePassRepository (Epic 29 / Story 29-4)
 *   with a mocked Prisma client (no DB).
 */
import { describe, it, expect, beforeEach, vi } from "vitest";

const mockPrisma = {
  phaseGate: {
    findUnique: vi.fn(),
  },
};

vi.mock("../../database/client.js", () => ({
  prisma: mockPrisma,
}));

const { ToneGatePassRepository } = await import("../ToneGatePassRepository.js");

describe("ToneGatePassRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns true only when PhaseGate.toneGatePassed is true", async () => {
    mockPrisma.phaseGate.findUnique.mockResolvedValue({ toneGatePassed: true });
    const repository = new ToneGatePassRepository();

    await expect(repository.isToneGatePassed("user-1")).resolves.toBe(true);
    expect(mockPrisma.phaseGate.findUnique).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      select: { toneGatePassed: true },
    });
  });

  it("returns false when the row exists with toneGatePassed false", async () => {
    mockPrisma.phaseGate.findUnique.mockResolvedValue({ toneGatePassed: false });
    const repository = new ToneGatePassRepository();

    await expect(repository.isToneGatePassed("user-1")).resolves.toBe(false);
  });

  it("returns false when the learner has no PhaseGate row yet", async () => {
    mockPrisma.phaseGate.findUnique.mockResolvedValue(null);
    const repository = new ToneGatePassRepository();

    await expect(repository.isToneGatePassed("user-2")).resolves.toBe(false);
  });
});
