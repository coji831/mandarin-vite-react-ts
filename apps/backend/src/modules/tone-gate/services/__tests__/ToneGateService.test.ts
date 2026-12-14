/**
 * @file apps/backend/src/modules/tone-gate/services/__tests__/ToneGateService.test.ts
 * @description Unit tests for ToneGateService (Epic 29 / Story 29.1) with a
 *   mocked repository.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ToneGateService } from "../ToneGateService.js";
import type { ToneGateRepository } from "../../repositories/ToneGateRepository.js";

function drillRow(id: string) {
  return {
    id,
    chinese: "妈麻",
    firstPinyin: "mā",
    secondPinyin: "má",
    firstTone: 1,
    secondTone: 2,
    tonePattern: "1+2",
    audioRef: `audio/tone-gate/${id}.mp3`,
    content_hash: "a".repeat(64),
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

describe("ToneGateService", () => {
  let repository: { findAllDrills: ReturnType<typeof vi.fn> };
  let service: ToneGateService;

  beforeEach(() => {
    repository = { findAllDrills: vi.fn() };
    service = new ToneGateService(repository as unknown as ToneGateRepository);
  });

  it("maps repository rows to the public drill DTO without internal columns", async () => {
    repository.findAllDrills.mockResolvedValue([drillRow("gate-01")]);

    const result = await service.getDrills();

    expect(result).toEqual([
      {
        id: "gate-01",
        chinese: "妈麻",
        firstPinyin: "mā",
        secondPinyin: "má",
        firstTone: 1,
        secondTone: 2,
        tonePattern: "1+2",
        audioRef: "audio/tone-gate/gate-01.mp3",
      },
    ]);
    expect(result[0]).not.toHaveProperty("content_hash");
  });

  it("returns the 20 drills in repository order", async () => {
    const rows = Array.from({ length: 20 }, (_, i) =>
      drillRow(`gate-${String(i + 1).padStart(2, "0")}`),
    );
    repository.findAllDrills.mockResolvedValue(rows);

    const result = await service.getDrills();

    expect(result).toHaveLength(20);
    expect(result[0].id).toBe("gate-01");
    expect(result[19].id).toBe("gate-20");
  });

  it("returns an empty array when there are no drills", async () => {
    repository.findAllDrills.mockResolvedValue([]);

    await expect(service.getDrills()).resolves.toEqual([]);
  });
});
