/**
 * @file apps/backend/src/modules/review/repositories/__tests__/ReviewRepository.enqueueWordItem.test.ts
 * @description Epic 39 / Story 39-3 save path: `ReviewRepository.enqueueWordItem` queues a
 * word on one dimension with a compound-key upsert whose `update` is empty. The contract is
 * pinned on the Prisma call: an existing row is never written, so its schedule, stability
 * and production counters cannot move, and no rating or study count is recorded.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../../shared/infrastructure/database/client.js", () => {
  const srsCardState = {
    upsert: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
  };
  return {
    prisma: {
      srsCardState,
      $transaction: vi.fn(),
    },
  };
});

import { prisma } from "../../../../shared/infrastructure/database/client.js";
import { ReviewRepository } from "../ReviewRepository.js";

describe("ReviewRepository.enqueueWordItem (Epic 39 / Story 39-3)", () => {
  let repository: ReviewRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    repository = new ReviewRepository();
  });

  it("upserts on the (user, word, wordId, dimension) key", async () => {
    await repository.enqueueWordItem("user-1", "w_00001", "audio_spoken");

    expect(prisma.srsCardState.upsert).toHaveBeenCalledTimes(1);
    const args = vi.mocked(prisma.srsCardState.upsert).mock.calls[0][0] as unknown as {
      where: Record<string, Record<string, unknown>>;
    };
    expect(args.where).toEqual({
      userId_itemType_itemId_skillDimension: {
        userId: "user-1",
        itemType: "word",
        itemId: "w_00001",
        skillDimension: "audio_spoken",
      },
    });
  });

  it("writes nothing to an existing row: the update branch is empty, so no schedule or mastery column moves", async () => {
    await repository.enqueueWordItem("user-1", "w_00001", "audio_spoken");

    const args = vi.mocked(prisma.srsCardState.upsert).mock.calls[0][0] as { update: object };
    expect(args.update).toEqual({});
    expect(prisma.srsCardState.update).not.toHaveBeenCalled();
  });

  it("creates an absent row due now, with no study, production or stability history", async () => {
    const before = Date.now();
    await repository.enqueueWordItem("user-1", "w_00001", "digital_recognition");

    const args = vi.mocked(prisma.srsCardState.upsert).mock.calls[0][0] as {
      create: Record<string, unknown>;
    };
    expect(args.create).toMatchObject({
      userId: "user-1",
      itemType: "word",
      itemId: "w_00001",
      skillDimension: "digital_recognition",
      intervalDays: 1,
      source: "viewed",
    });
    expect((args.create.nextReview as Date).getTime()).toBeGreaterThanOrEqual(before);
    expect(args.create).not.toHaveProperty("studyCount");
    expect(args.create).not.toHaveProperty("stabilityDays");
    expect(args.create).not.toHaveProperty("productionSuccessCount");
    expect(args.create).not.toHaveProperty("productionSessionCount");
    expect(args.create).not.toHaveProperty("lastProductionAt");
  });

  it("runs no recognition projection and no rating transaction", async () => {
    await repository.enqueueWordItem("user-1", "w_00001", "digital_recognition");

    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(prisma.srsCardState.create).not.toHaveBeenCalled();
  });
});
