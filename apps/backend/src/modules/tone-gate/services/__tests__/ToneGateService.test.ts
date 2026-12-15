/**
 * @file apps/backend/src/modules/tone-gate/services/__tests__/ToneGateService.test.ts
 * @description Unit tests for ToneGateService (Epic 29 / Stories 29.1 + 29.4)
 *   with mocked dependencies.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ToneGateService } from "../ToneGateService.js";
import type { ToneGateRepository } from "../../repositories/ToneGateRepository.js";
import type { ToneGatePassRepository } from "../../../../shared/infrastructure/repositories/ToneGatePassRepository.js";
import type { ToneGateTokenService } from "../../../../shared/infrastructure/security/ToneGateTokenService.js";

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
  let passRepository: { isToneGatePassed: ReturnType<typeof vi.fn> };
  let tokenService: { isValidToken: ReturnType<typeof vi.fn> };
  let service: ToneGateService;

  beforeEach(() => {
    repository = { findAllDrills: vi.fn() };
    passRepository = { isToneGatePassed: vi.fn() };
    tokenService = { isValidToken: vi.fn() };
    service = new ToneGateService(
      repository as unknown as ToneGateRepository,
      passRepository as unknown as ToneGatePassRepository,
      tokenService as unknown as ToneGateTokenService,
    );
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

  describe("status (Story 29.4)", () => {
    it("reports the registered learner's server-side pass", async () => {
      passRepository.isToneGatePassed.mockResolvedValue(true);

      await expect(service.getStatusForRegisteredUser("user-1")).resolves.toEqual({ passed: true });
      expect(passRepository.isToneGatePassed).toHaveBeenCalledWith("user-1");
    });

    it("reports not passed for a registered learner without the pass", async () => {
      passRepository.isToneGatePassed.mockResolvedValue(false);

      await expect(service.getStatusForRegisteredUser("user-2")).resolves.toEqual({
        passed: false,
      });
    });

    it("reports the guest pass from a valid token", () => {
      tokenService.isValidToken.mockReturnValue(true);

      expect(service.getStatusForGuestToken("signed-token")).toEqual({ passed: true });
      expect(tokenService.isValidToken).toHaveBeenCalledWith("signed-token");
      expect(passRepository.isToneGatePassed).not.toHaveBeenCalled();
    });

    it("reports not passed for a missing or invalid guest token", () => {
      tokenService.isValidToken.mockReturnValue(false);

      expect(service.getStatusForGuestToken(undefined)).toEqual({ passed: false });
      expect(tokenService.isValidToken).toHaveBeenCalledWith(undefined);
    });
  });
});
