/**
 * @file apps/backend/src/modules/activity/__tests__/activity-service-record-within.test.ts
 * @description Unit tests for `ActivityService.recordWithin` (Epic 45 blocking fix): the
 *   transaction-aware review_rating write. Unlike `record`, it is awaited and never swallows:
 *   a validation or persistence failure throws so the enclosing transaction rolls back.
 */
import { describe, it, expect, vi } from "vitest";
import type { ActivityEventInput } from "@mandarin/shared-types";
import type { Prisma } from "@prisma/client";
import { ActivityService } from "../services/ActivityService.js";
import type { ActivityEventRepository } from "../repositories/ActivityEventRepository.js";

const TX = {} as Prisma.TransactionClient;

const VALID_REVIEW_RATING: ActivityEventInput = {
  type: "review_rating",
  payload: { itemType: "word", itemId: "w_00001", rating: "good" },
};

function build() {
  const insertWithin = vi.fn().mockResolvedValue(undefined);
  const insert = vi.fn();
  const service = new ActivityService({
    insert,
    insertWithin,
  } as unknown as ActivityEventRepository);
  return { service, insertWithin, insert };
}

describe("ActivityService.recordWithin (Epic 45 blocking fix)", () => {
  it("writes the parsed event through the caller's transaction client", async () => {
    const { service, insertWithin, insert } = build();

    await service.recordWithin(TX, "user-1", VALID_REVIEW_RATING);

    expect(insertWithin).toHaveBeenCalledTimes(1);
    expect(insertWithin).toHaveBeenCalledWith(TX, "user-1", VALID_REVIEW_RATING);
    expect(insert).not.toHaveBeenCalled();
  });

  it("propagates a persistence failure instead of swallowing it", async () => {
    const { service, insertWithin } = build();
    insertWithin.mockRejectedValue(new Error("connection lost"));

    await expect(service.recordWithin(TX, "user-1", VALID_REVIEW_RATING)).rejects.toThrow(
      "connection lost",
    );
  });

  it("throws and writes nothing for an empty userId", async () => {
    const { service, insertWithin } = build();

    await expect(service.recordWithin(TX, "   ", VALID_REVIEW_RATING)).rejects.toThrow(
      "Failed to record activity event: missing userId",
    );
    expect(insertWithin).not.toHaveBeenCalled();
  });

  it("throws and writes nothing for an event that fails validation", async () => {
    const { service, insertWithin } = build();
    const invalid = {
      type: "not_a_real_event",
      payload: {},
    } as unknown as ActivityEventInput;

    await expect(service.recordWithin(TX, "user-1", invalid)).rejects.toThrow(
      "Failed to record activity event: validation failed",
    );
    expect(insertWithin).not.toHaveBeenCalled();
  });
});
