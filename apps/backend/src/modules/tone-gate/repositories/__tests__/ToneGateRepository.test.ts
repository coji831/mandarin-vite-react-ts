/**
 * @file apps/backend/src/modules/tone-gate/repositories/__tests__/ToneGateRepository.test.ts
 * @description Unit tests for ToneGateRepository (Epic 29 / Story 29.1) with a
 *   mocked Prisma client (no DB).
 */
import { describe, it, expect, beforeEach, vi } from "vitest";

const mockPrisma = {
  toneGateDrill: {
    findMany: vi.fn(),
  },
  phaseGate: {
    upsert: vi.fn(),
  },
};

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: mockPrisma,
}));

const { ToneGateRepository } = await import("../ToneGateRepository.js");

describe("ToneGateRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns all drills ordered by id", async () => {
    const rows = [{ id: "gate-01" }, { id: "gate-02" }];
    mockPrisma.toneGateDrill.findMany.mockResolvedValue(rows);
    const repository = new ToneGateRepository();

    await expect(repository.findAllDrills()).resolves.toEqual(rows);
    expect(mockPrisma.toneGateDrill.findMany).toHaveBeenCalledWith({
      orderBy: { id: "asc" },
    });
  });

  it("returns an empty array when the table has no rows", async () => {
    mockPrisma.toneGateDrill.findMany.mockResolvedValue([]);
    const repository = new ToneGateRepository();

    await expect(repository.findAllDrills()).resolves.toEqual([]);
  });

  it("marks the gate passed via a PhaseGate upsert (field + timestamp)", async () => {
    mockPrisma.phaseGate.upsert.mockResolvedValue({});
    const repository = new ToneGateRepository();
    const passedAt = new Date("2026-12-17T12:00:00.000Z");

    await repository.markToneGatePassed("user-1", passedAt);

    expect(mockPrisma.phaseGate.upsert).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      update: { toneGatePassed: true, toneGatePassedAt: passedAt },
      create: { userId: "user-1", toneGatePassed: true, toneGatePassedAt: passedAt },
    });
  });
});
