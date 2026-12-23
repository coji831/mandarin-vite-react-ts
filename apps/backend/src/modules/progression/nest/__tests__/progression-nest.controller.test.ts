/**
 * @file apps/backend/src/modules/progression/nest/__tests__/progression-nest-controller.test.ts
 * @description Unit tests for `ProgressionNestController` (Story 24-13 — Quiz +
 * Progression Port). Adapts the Express `ProgressionController` test surface to
 * the Nest controller shape — same guest session-local/empty shapes, same
 * service delegation + ReviewService side-effect, same 4xx/5xx codes. The
 * CALIBRATED `/gates` guest branch (24-13) is asserted explicitly, against
 * HAND-WRITTEN payloads — Phase 1 locked (`reason: "GUEST"`), and (since 25-2)
 * a stubbed Phase-4 guest turning every gate passed. The guest answer comes from
 * `createGuestPhaseGate()`, so stubbing it proves the projection is wired to the
 * one shared source rather than to a second literal.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { BadRequestException, InternalServerErrorException } from "@nestjs/common";
import type { Request } from "express";
import { createGuestPhaseGate } from "@mandarin/shared-constants";
import { ProgressionNestController } from "../progression-nest.controller.js";

// BOTH guest branches derive from `createGuestPhaseGate()`. Wrapping it (the
// default implementation is the real function) is how the tests below prove the
// derivation goes through the shared answer: stub a Phase-4 guest and the gates
// must move, which a second hard-coded literal could not do.
vi.mock("@mandarin/shared-constants", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@mandarin/shared-constants")>();
  return { ...actual, createGuestPhaseGate: vi.fn(actual.createGuestPhaseGate) };
});

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  })),
}));

function makeReq(overrides: Record<string, unknown> = {}) {
  return {
    userId: "user123",
    query: {},
    body: {},
    params: {},
    ...overrides,
  } as unknown as Request;
}

describe("ProgressionNestController (Story 24-13)", () => {
  let controller: ProgressionNestController;
  let mockProgressionService: {
    getOrCreateFoundationProgress: ReturnType<typeof vi.fn>;
    upsertFoundationProgress: ReturnType<typeof vi.fn>;
    getOrCreatePhaseGate: ReturnType<typeof vi.fn>;
    getGateStatus: ReturnType<typeof vi.fn>;
    updatePhaseGate: ReturnType<typeof vi.fn>;
    acknowledgePivotPreview: ReturnType<typeof vi.fn>;
    getRadicalProgress: ReturnType<typeof vi.fn>;
    upsertRadicalProgress: ReturnType<typeof vi.fn>;
  };
  let mockReviewService: { recordRating: ReturnType<typeof vi.fn> };
  let mockPivotStatus: { getStatus: ReturnType<typeof vi.fn> };
  let mockReleaseFlags: { isEnabled: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockProgressionService = {
      getOrCreateFoundationProgress: vi.fn(),
      upsertFoundationProgress: vi.fn(),
      getOrCreatePhaseGate: vi.fn(),
      getGateStatus: vi.fn(),
      updatePhaseGate: vi.fn(),
      acknowledgePivotPreview: vi.fn(),
      getRadicalProgress: vi.fn(),
      upsertRadicalProgress: vi.fn(),
    };
    mockReviewService = { recordRating: vi.fn() };
    mockPivotStatus = { getStatus: vi.fn() };
    mockReleaseFlags = { isEnabled: vi.fn().mockResolvedValue(true) };
    controller = new ProgressionNestController(
      mockProgressionService as never,
      mockReviewService as never,
      mockPivotStatus as never,
      mockReleaseFlags as never,
    );
  });

  describe("getPivotStatus (GET, optionalAuth; Epic 40 / Story 40-5)", () => {
    const status = {
      pivoted: true,
      track: "fast_casual",
      masteredSpoken: 300,
      threshold: 300,
      readiness: { dependencyRatio: null, homophoneClusters: 0 },
    };

    it("signed-in learner → 200 with the status for the authenticated userId", async () => {
      mockPivotStatus.getStatus.mockResolvedValue(status);

      const result = await controller.getPivotStatus(makeReq({ userId: "user-1" }));

      expect(result).toEqual(status);
      expect(mockReleaseFlags.isEnabled).toHaveBeenCalledWith("month4_pivot_enabled", {
        userId: "user-1",
      });
      expect(mockPivotStatus.getStatus).toHaveBeenCalledWith("user-1");
    });

    it("flag OFF for a signed-in learner → 200 with the empty pre-pivot status, never the learner's status (Epic 48 contract change: was 404)", async () => {
      mockReleaseFlags.isEnabled.mockResolvedValue(false);
      mockPivotStatus.getStatus.mockResolvedValue({ ...status, pivoted: false, track: null });

      const result = await controller.getPivotStatus(makeReq({ userId: "user-1" }));

      expect(result).toEqual({ ...status, pivoted: false, track: null });
      expect(mockPivotStatus.getStatus).toHaveBeenCalledTimes(1);
      expect(mockPivotStatus.getStatus).toHaveBeenCalledWith(undefined);
      expect(mockPivotStatus.getStatus).not.toHaveBeenCalledWith("user-1");
    });

    it("guest → the status service answers the empty status for an undefined userId", async () => {
      mockPivotStatus.getStatus.mockResolvedValue({ ...status, pivoted: false, track: null });

      await controller.getPivotStatus(makeReq({ userId: undefined }));

      expect(mockPivotStatus.getStatus).toHaveBeenCalledWith(undefined);
    });

    it("a failing status read answers 500 LOAD_FAILED", async () => {
      mockPivotStatus.getStatus.mockRejectedValue(new Error("db down"));

      await expect(controller.getPivotStatus(makeReq({ userId: "user-1" }))).rejects.toMatchObject({
        status: 500,
      });
    });
  });

  describe("acknowledgePivotPreview (POST, requireAuth; Epic 40 / Story 40-6)", () => {
    it("signed-in learner → resolves with no body and delegates the userId", async () => {
      mockProgressionService.acknowledgePivotPreview.mockResolvedValue(undefined);

      const result = await controller.acknowledgePivotPreview(makeReq({ userId: "user-1" }));

      expect(result).toBeUndefined();
      expect(mockProgressionService.acknowledgePivotPreview).toHaveBeenCalledWith("user-1");
    });

    it("a failing write answers 500 UPDATE_FAILED with the Failed to ... message", async () => {
      mockProgressionService.acknowledgePivotPreview.mockRejectedValue(new Error("db down"));

      await expect(
        controller.acknowledgePivotPreview(makeReq({ userId: "user-1" })),
      ).rejects.toMatchObject({
        status: 500,
        response: {
          code: "UPDATE_FAILED",
          message: "Failed to acknowledge pivot preview",
        },
      });
    });
  });

  describe("getFoundationProgress (GET, optionalAuth)", () => {
    it("guest → 200 [] (no tracking data, no service call)", async () => {
      const req = makeReq({ userId: undefined });

      const result = await controller.getFoundationProgress(req);

      expect(mockProgressionService.getOrCreateFoundationProgress).not.toHaveBeenCalled();
      expect(result).toEqual([]);
    });

    it("registered user → delegates to the service", async () => {
      const req = makeReq();
      mockProgressionService.getOrCreateFoundationProgress.mockResolvedValue([
        { sectionId: "pinyin" },
      ]);

      const result = await controller.getFoundationProgress(req);

      expect(mockProgressionService.getOrCreateFoundationProgress).toHaveBeenCalledWith("user123");
      expect(result).toEqual([{ sectionId: "pinyin" }]);
    });
  });

  describe("markSectionCompleted (PUT /foundation-progress/:sectionId, requireAuth)", () => {
    it("guest → 200 no-op { sectionId, completed: false }", async () => {
      const req = makeReq({ userId: undefined, params: { sectionId: "tones" } });

      const result = await controller.markSectionCompleted("tones", req);

      expect(mockProgressionService.upsertFoundationProgress).not.toHaveBeenCalled();
      expect(result).toEqual({ sectionId: "tones", completed: false });
    });

    it("registered user → delegates with completed=true", async () => {
      const req = makeReq({ params: { sectionId: "tones" } });
      mockProgressionService.upsertFoundationProgress.mockResolvedValue({
        sectionId: "tones",
        completed: true,
      });

      const result = await controller.markSectionCompleted("tones", req);

      expect(mockProgressionService.upsertFoundationProgress).toHaveBeenCalledWith(
        "user123",
        "tones",
        true,
      );
      expect(result).toEqual({ sectionId: "tones", completed: true });
    });

    it("invalid sectionId → 400 VALIDATION_ERROR envelope", async () => {
      const req = makeReq({ params: { sectionId: "bogus" } });
      mockProgressionService.upsertFoundationProgress.mockRejectedValue(
        new Error("Invalid sectionId: bogus"),
      );

      const err = await controller.markSectionCompleted("bogus", req).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getResponse()).toEqual({
        code: "VALIDATION_ERROR",
        message: "Invalid sectionId: bogus",
      });
    });
  });

  describe("getPhaseGate (GET /phase-gate, optionalAuth)", () => {
    it("guest → 200 calibrated createGuestPhaseGate (Phase-1, isGuest)", async () => {
      const req = makeReq({ userId: undefined });

      const result = (await controller.getPhaseGate(req)) as Record<string, unknown>;

      // `createGuestPhaseGate()` stamps `now`, so compare the deterministic
      // calibrated fields rather than deep-equal against a re-invoked call.
      expect(result.id).toBe("guest-unlocked");
      expect(result.currentPhase).toBe(1);
      expect(result.isGuest).toBe(true);
      expect(result.phase1Passed).toBe(false);
      expect(result.phase2Passed).toBe(false);
      expect(result.phase3Passed).toBe(false);
      expect(result.phase4Unlocked).toBe(false);
    });

    it("registered user → delegates to the service", async () => {
      const req = makeReq();
      mockProgressionService.getOrCreatePhaseGate.mockResolvedValue({ currentPhase: 3 });

      const result = await controller.getPhaseGate(req);

      expect(mockProgressionService.getOrCreatePhaseGate).toHaveBeenCalledWith("user123");
      expect(result).toEqual({ currentPhase: 3 });
    });
  });

  describe("getGates (GET /gates, optionalAuth) — CALIBRATED guest branch (24-13)", () => {
    it("guest → 200 Phase-1-only gates (NOT all-passed; agrees with createGuestPhaseGate)", async () => {
      const req = makeReq({ userId: undefined });

      const result = (await controller.getGates(req)) as Record<string, unknown>;

      expect(mockProgressionService.getGateStatus).not.toHaveBeenCalled();
      for (const gate of ["phase2Gate", "characterCountGate", "phase3To4Gate"]) {
        expect(result[gate]).toEqual({
          passed: false,
          reason: "GUEST",
          details: "Guest — Phase 1 only",
        });
      }
    });

    it("guest → /gates follows a stubbed createGuestPhaseGate() (Phase 4 → every gate passed)", async () => {
      // Hand-written expectation, NOT `buildGuestGateStatus(...)`: comparing the
      // controller's output against the very function it calls cannot fail. The
      // Phase-1 case above pins the locked wire shape; this one pins the wiring
      // (one shared guest answer) and the phase-2+ shape — `passed: true`, no
      // `reason` key at all.
      // `createGuestPhaseGate()` types `currentPhase` as the literal `1`, so the
      // stub widens just that field (single cast, no double-cast) to drive the
      // derivation with a second phase.
      const phaseFourGuest: { currentPhase: number } = { ...createGuestPhaseGate() };
      phaseFourGuest.currentPhase = 4;
      vi.mocked(createGuestPhaseGate).mockReturnValueOnce(
        phaseFourGuest as ReturnType<typeof createGuestPhaseGate>,
      );

      const gates = (await controller.getGates(makeReq({ userId: undefined }))) as Record<
        string,
        unknown
      >;

      expect(mockProgressionService.getGateStatus).not.toHaveBeenCalled();
      for (const gate of ["phase2Gate", "characterCountGate", "phase3To4Gate"]) {
        expect(gates[gate]).toEqual({ passed: true, details: "Guest — Phase 4 only" });
        expect(Object.keys(gates[gate] as object)).toEqual(["passed", "details"]);
      }
    });

    it("registered user → delegates to the service", async () => {
      const req = makeReq();
      mockProgressionService.getGateStatus.mockResolvedValue({
        phase2Gate: { passed: true, reason: "GRANDFATHERED" },
      });

      const result = await controller.getGates(req);

      expect(mockProgressionService.getGateStatus).toHaveBeenCalledWith("user123");
      expect(result).toEqual({ phase2Gate: { passed: true, reason: "GRANDFATHERED" } });
    });
  });

  describe("updatePhaseGate (PUT /phase-gate, requireAuth)", () => {
    it("registered user → delegates with phase/passed/gateCriteria", async () => {
      const req = makeReq();
      mockProgressionService.updatePhaseGate.mockResolvedValue({ currentPhase: 2 });

      const result = await controller.updatePhaseGate(
        { phase: 1, passed: true, gateCriteria: "quiz" },
        req,
      );

      expect(mockProgressionService.updatePhaseGate).toHaveBeenCalledWith("user123", {
        phase: 1,
        passed: true,
        gateCriteria: "quiz",
      });
      expect(result).toEqual({ currentPhase: 2 });
    });

    it("service error → 500 UPDATE_FAILED envelope", async () => {
      const req = makeReq();
      mockProgressionService.updatePhaseGate.mockRejectedValue(new Error("boom"));

      const err = await controller
        .updatePhaseGate({ phase: 1, passed: true, gateCriteria: "quiz" }, req)
        .then(
          () => {
            throw new Error("expected rejection");
          },
          (e: unknown) => e,
        );

      expect(err).toBeInstanceOf(InternalServerErrorException);
      expect((err as InternalServerErrorException).getResponse()).toEqual({
        code: "UPDATE_FAILED",
        message: "Failed to update phase gate",
      });
    });
  });

  describe("getRadicalProgress (GET /radical-progress, optionalAuth)", () => {
    it("guest → 200 []", async () => {
      const req = makeReq({ userId: undefined });

      const result = await controller.getRadicalProgress(req);

      expect(mockProgressionService.getRadicalProgress).not.toHaveBeenCalled();
      expect(result).toEqual([]);
    });

    it("registered user → delegates to the service", async () => {
      const req = makeReq();
      mockProgressionService.getRadicalProgress.mockResolvedValue([{ radicalId: "rad_0001" }]);

      const result = await controller.getRadicalProgress(req);

      expect(mockProgressionService.getRadicalProgress).toHaveBeenCalledWith("user123");
      expect(result).toEqual([{ radicalId: "rad_0001" }]);
    });
  });

  describe("upsertRadicalProgress (PUT /radical-progress/:radicalId, requireAuth)", () => {
    it("guest → 200 no-op { radicalId, memorized, recognitionLevel }", async () => {
      const req = makeReq({
        userId: undefined,
        params: { radicalId: "rad_0001" },
        body: { memorized: true },
      });

      const result = await controller.upsertRadicalProgress("rad_0001", { memorized: true }, req);

      expect(mockProgressionService.upsertRadicalProgress).not.toHaveBeenCalled();
      expect(mockReviewService.recordRating).not.toHaveBeenCalled();
      expect(result).toEqual({ radicalId: "rad_0001", memorized: true, recognitionLevel: 0 });
    });

    it("registered user → delegates + ReviewItem side-effect when memorized", async () => {
      const req = makeReq({ params: { radicalId: "rad_0001" }, body: { memorized: true } });
      mockProgressionService.upsertRadicalProgress.mockResolvedValue({
        radicalId: "rad_0001",
        memorized: true,
      });
      mockReviewService.recordRating.mockResolvedValue({ intervalDays: 1 });

      const result = await controller.upsertRadicalProgress("rad_0001", { memorized: true }, req);

      expect(mockProgressionService.upsertRadicalProgress).toHaveBeenCalledWith(
        "user123",
        "rad_0001",
        {
          memorized: true,
          recognitionLevel: 0,
        },
      );
      expect(mockReviewService.recordRating).toHaveBeenCalledWith("user123", {
        itemType: "radical",
        itemId: "rad_0001",
        rating: "good",
      });
      expect(result).toEqual({ radicalId: "rad_0001", memorized: true });
    });

    it("registered user → NO ReviewItem side-effect when memorized=false", async () => {
      const req = makeReq({ params: { radicalId: "rad_0001" }, body: { memorized: false } });
      mockProgressionService.upsertRadicalProgress.mockResolvedValue({ radicalId: "rad_0001" });

      await controller.upsertRadicalProgress("rad_0001", { memorized: false }, req);

      expect(mockReviewService.recordRating).not.toHaveBeenCalled();
    });

    it("invalid radicalId → 400 VALIDATION_ERROR envelope", async () => {
      const req = makeReq({ params: { radicalId: "bogus" }, body: { memorized: true } });
      mockProgressionService.upsertRadicalProgress.mockRejectedValue(
        new Error("Invalid radicalId: bogus"),
      );

      const err = await controller.upsertRadicalProgress("bogus", { memorized: true }, req).then(
        () => {
          throw new Error("expected rejection");
        },
        (e: unknown) => e,
      );

      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getResponse()).toEqual({
        code: "VALIDATION_ERROR",
        message: "Failed to update radical progress",
      });
    });
  });
});
