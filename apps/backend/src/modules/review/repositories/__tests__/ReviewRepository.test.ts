/**
 * @file apps/backend/src/modules/review/repositories/__tests__/ReviewRepository.test.ts
 * @description P0-1 regression tests (Story 24-1 + re-authored in Story 24-11)
 * — `findByUserAndTypes` and `countDue` structurally reject `undefined` userId
 * BEFORE any Prisma call, so a guest / missing-auth caller can never read or
 * count another user's SRS rows through a Prisma ignore-`undefined` where-key.
 *
 * Story 24-11 (Review Port + SRS Schema): the repository is RE-POINTED from
 * `ReviewItem` to the absorbed additive `SrsCardState` table, so these tests
 * now mock `prisma.srsCardState` — the P0-1 structural rejection is verified
 * against the live SRS table the review feature reads/writes. The Nest-land
 * defense-in-depth (calibrated `RequireAuthGuard` rejects guests at the HTTP
 * boundary before the controller) is covered by the review parity harness and
 * the Nest controller regression test.
 *
 * Story 24-1: P0-1 Security Stopgap.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../../shared/infrastructure/database/client.js", () => {
  const srsCardState = {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    upsert: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
    count: vi.fn(),
  };

  const word = {
    findMany: vi.fn(),
  };

  return {
    prisma: {
      srsCardState,
      word,
      $transaction: vi.fn(
        async (callback: (tx: { srsCardState: typeof srsCardState }) => unknown) =>
          callback({ srsCardState }),
      ),
    },
  };
});

import { prisma } from "../../../../shared/infrastructure/database/client.js";
import { ReviewRepository } from "../ReviewRepository.js";

describe("ReviewRepository — P0-1 cross-tenant leak stopgap (Story 24-1 + 24-11)", () => {
  let repository: ReviewRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    repository = new ReviewRepository();
  });

  describe("findByUserAndTypes", () => {
    it("returns [] and never touches Prisma when userId is undefined", async () => {
      const result = await repository.findByUserAndTypes(undefined, ["radical"]);

      expect(result).toEqual([]);
      expect(prisma.srsCardState.findMany).not.toHaveBeenCalled();
    });

    it("queries Prisma scoped to the given userId when defined", async () => {
      vi.mocked(prisma.srsCardState.findMany).mockResolvedValue([]);

      const result = await repository.findByUserAndTypes("user123", ["radical", "tone"]);

      expect(prisma.srsCardState.findMany).toHaveBeenCalledWith({
        where: { userId: "user123", itemType: { in: ["radical", "tone"] } },
        orderBy: { nextReview: "asc" },
      });
      expect(result).toEqual([]);
    });
  });

  describe("countDue", () => {
    it("returns 0 and never touches Prisma when userId is undefined", async () => {
      const result = await repository.countDue(undefined, "radical");

      expect(result).toBe(0);
      expect(prisma.srsCardState.count).not.toHaveBeenCalled();
    });

    it("counts only the given user's due rows when userId is defined", async () => {
      vi.mocked(prisma.srsCardState.count).mockResolvedValue(3);

      const result = await repository.countDue("user123", "radical");

      expect(prisma.srsCardState.count).toHaveBeenCalledWith({
        where: {
          userId: "user123",
          nextReview: { lte: expect.any(Date) },
          itemType: { startsWith: "radical" },
        },
      });
      expect(result).toBe(3);
    });
  });

  describe("findWordReviewPool (Epic 35 / Story 35-3)", () => {
    it("loads HSK 1-2 words through the WordHskLevel tags with a minimal projection", async () => {
      const pool = [{ id: "w_00001", simplified: "爱", pinyin: "ai4", meaning: "to love" }];
      vi.mocked(prisma.word.findMany).mockResolvedValue(pool as never);

      const result = await repository.findWordReviewPool();

      expect(prisma.word.findMany).toHaveBeenCalledWith({
        where: {
          simplified: { not: null },
          wordHskLevels: { some: { hskLevel: { in: [1, 2] } } },
        },
        select: {
          id: true,
          simplified: true,
          pinyin: true,
          meaning: true,
          wordHskLevels: { select: { hskLevel: true } },
        },
        orderBy: { id: "asc" },
      });
      expect(result).toEqual(pool);
    });
  });

  describe("skill dimension (Epic 27 / Story 27-1)", () => {
    it("reads the legacy row with a null dimension when none is given", async () => {
      vi.mocked(prisma.srsCardState.findFirst).mockResolvedValue(null);

      await repository.findByUserAndItem("user123", "radical", "rad_0001");

      expect(prisma.srsCardState.findFirst).toHaveBeenCalledWith({
        where: {
          userId: "user123",
          itemType: "radical",
          itemId: "rad_0001",
          skillDimension: null,
        },
      });
      expect(prisma.srsCardState.findUnique).not.toHaveBeenCalled();
    });

    it("reads one dimension's row without touching the others", async () => {
      vi.mocked(prisma.srsCardState.findUnique).mockResolvedValue(null);

      await repository.findByUserAndItem("user123", "word", "w_00001", "digital_recognition");

      expect(prisma.srsCardState.findUnique).toHaveBeenCalledWith({
        where: {
          userId_itemType_itemId_skillDimension: {
            userId: "user123",
            itemType: "word",
            itemId: "w_00001",
            skillDimension: "digital_recognition",
          },
        },
      });
      expect(prisma.srsCardState.findFirst).not.toHaveBeenCalled();
    });

    it("upserts a dimension row on the four-column key", async () => {
      vi.mocked(prisma.srsCardState.upsert).mockResolvedValue({} as never);

      await repository.upsert(
        "user123",
        "word",
        "w_00001",
        { studyCount: 1, correctCount: 1, intervalDays: 2, source: "due" },
        "audio_spoken",
      );

      const call = vi.mocked(prisma.srsCardState.upsert).mock.calls[0][0];
      expect(call.where).toEqual({
        userId_itemType_itemId_skillDimension: {
          userId: "user123",
          itemType: "word",
          itemId: "w_00001",
          skillDimension: "audio_spoken",
        },
      });
      expect(call.create.skillDimension).toBe("audio_spoken");
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it("updates the existing legacy row in a transaction when no dimension is given", async () => {
      vi.mocked(prisma.srsCardState.findFirst).mockResolvedValue({ id: "srs-1" } as never);
      vi.mocked(prisma.srsCardState.update).mockResolvedValue({} as never);

      await repository.upsert("user123", "radical", "rad_0001", { studyCount: 2 });

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(prisma.srsCardState.update).toHaveBeenCalledWith({
        where: { id: "srs-1" },
        data: expect.objectContaining({ studyCount: 2 }),
      });
      expect(prisma.srsCardState.create).not.toHaveBeenCalled();
      expect(prisma.srsCardState.upsert).not.toHaveBeenCalled();
    });

    it("runs afterWrite in the same transaction and propagates its failure (Epic 45 blocking fix)", async () => {
      vi.mocked(prisma.srsCardState.upsert).mockResolvedValue({} as never);
      const afterWrite = vi.fn().mockRejectedValue(new Error("Failed to record activity event"));

      await expect(
        repository.upsert(
          "user123",
          "word",
          "w_00001",
          { studyCount: 1 },
          "audio_spoken",
          afterWrite,
        ),
      ).rejects.toThrow("Failed to record activity event");

      // One transaction wraps the write and the hook; the hook's rejection rejects the whole
      // $transaction callback, which is what makes Prisma roll the SrsCardState write back.
      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(afterWrite).toHaveBeenCalledTimes(1);
      expect(afterWrite).toHaveBeenCalledWith(
        expect.objectContaining({ srsCardState: expect.anything() }),
      );
    });

    it("creates the legacy row with a null dimension when none exists", async () => {
      vi.mocked(prisma.srsCardState.findFirst).mockResolvedValue(null);
      vi.mocked(prisma.srsCardState.create).mockResolvedValue({} as never);

      await repository.upsert("user123", "radical", "rad_0001", { studyCount: 1, source: "due" });

      expect(prisma.srsCardState.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId: "user123",
          itemType: "radical",
          itemId: "rad_0001",
          skillDimension: null,
          source: "due",
        }),
      });
      expect(prisma.srsCardState.update).not.toHaveBeenCalled();
    });

    it("writes the rating source on the update path too (Story 35-4)", async () => {
      vi.mocked(prisma.srsCardState.findFirst).mockResolvedValue({ id: "srs-1" } as never);
      vi.mocked(prisma.srsCardState.update).mockResolvedValue({} as never);

      await repository.upsert("user123", "word", "w_00001", {
        studyCount: 1,
        source: "quiz_failure",
      });

      expect(prisma.srsCardState.update).toHaveBeenCalledWith({
        where: { id: "srs-1" },
        data: expect.objectContaining({ source: "quiz_failure" }),
      });
    });

    it("writes the mastery columns on the upsert update and create (Story 35-2)", async () => {
      const lastProductionAt = new Date("2026-12-01T12:00:00.000Z");
      vi.mocked(prisma.srsCardState.upsert).mockResolvedValue({} as never);

      await repository.upsert(
        "user123",
        "word",
        "w_00001",
        {
          studyCount: 1,
          correctCount: 1,
          intervalDays: 2,
          source: "due",
          stabilityDays: 2,
          productionSuccessCount: 1,
          productionSessionCount: 1,
          lastProductionAt,
        },
        "audio_spoken",
      );

      const call = vi.mocked(prisma.srsCardState.upsert).mock.calls[0][0];
      const masteryFields = {
        stabilityDays: 2,
        productionSuccessCount: 1,
        productionSessionCount: 1,
        lastProductionAt,
      };
      expect(call.update).toEqual(expect.objectContaining(masteryFields));
      expect(call.create).toEqual(expect.objectContaining(masteryFields));
    });
  });
});
