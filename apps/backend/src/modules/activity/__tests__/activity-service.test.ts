/**
 * @file apps/backend/src/modules/activity/__tests__/activity-service.test.ts
 * @description Unit tests for `ActivityService` (Epic 32 / Story 32-3): the
 *   non-blocking single write path. Covers valid writes (parsed event, never
 *   `createdAt`), empty `userId` drop, invalid event drop, nested PII drop,
 *   repository failure (never throws, error logged), delayed repository
 *   (`record` returns synchronously, `drain` waits) and `drain` swallowing
 *   rejections.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { MockInstance } from "vitest";
import type { ActivityEventInput, ActivityEventRecord } from "@mandarin/shared-types";
import { ActivityService } from "../services/ActivityService.js";
import type { ActivityEventRepository } from "../repositories/ActivityEventRepository.js";

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const VALID_REVIEW_RATING: ActivityEventInput = {
  type: "review_rating",
  payload: {
    itemType: "vocab",
    itemId: "word-1",
    rating: "good",
    skillDimension: "tone",
    source: "srs",
    responseMs: 1200,
  },
};

function persistedRecord(userId: string, event: ActivityEventInput): ActivityEventRecord {
  return {
    ...event,
    id: "evt-1",
    userId,
    createdAt: "2026-12-17T00:00:00.000Z",
  } as ActivityEventRecord;
}

describe("ActivityService (Epic 32 / Story 32-3)", () => {
  let insert: ReturnType<typeof vi.fn>;
  let service: ActivityService;
  let warnSpy: MockInstance;
  let errorSpy: MockInstance;

  beforeEach(() => {
    // Both warn and error lines go to stderr now (structured JSON logger).
    warnSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    errorSpy = warnSpy;
    insert = vi.fn(async (userId: string, event: ActivityEventInput) =>
      persistedRecord(userId, event),
    );
    service = new ActivityService({ insert } as unknown as ActivityEventRepository);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("inserts the parsed event with the userId and no createdAt field", async () => {
    service.record("user-1", VALID_REVIEW_RATING);
    await service.drain();

    expect(insert).toHaveBeenCalledTimes(1);
    const [userId, event] = insert.mock.calls[0] as [string, ActivityEventInput];
    expect(userId).toBe("user-1");
    expect(event).toEqual(VALID_REVIEW_RATING);
    expect(event).not.toHaveProperty("createdAt");
    expect(event.payload).not.toHaveProperty("createdAt");
  });

  it("drops an event when userId is empty or absent (warn, no insert)", async () => {
    service.record("", VALID_REVIEW_RATING);
    service.record("   ", VALID_REVIEW_RATING);
    service.record(undefined as unknown as string, VALID_REVIEW_RATING);
    await service.drain();

    expect(insert).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledTimes(3);
  });

  it("drops an invalid event or unknown type (warn, no insert)", async () => {
    service.record("user-1", {
      type: "track_preference_selected",
      payload: {},
    } as unknown as ActivityEventInput);
    service.record("user-1", {
      type: "review_rating",
      payload: { itemType: "vocab", itemId: "word-1" },
    } as unknown as ActivityEventInput);
    service.record("user-1", {
      type: "account_registered",
      payload: { unexpectedKey: true },
    } as unknown as ActivityEventInput);
    await service.drain();

    expect(insert).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledTimes(3);
  });

  it("drops an event carrying a nested PII key (warn, no insert)", async () => {
    service.record("user-1", {
      type: "account_registered",
      payload: { meta: { email: "learner@example.com" } },
    } as unknown as ActivityEventInput);
    await service.drain();

    expect(insert).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it("never throws and logs an error when the repository rejects", async () => {
    insert.mockRejectedValue(new Error("db down"));

    expect(() => service.record("user-1", VALID_REVIEW_RATING)).not.toThrow();
    await expect(service.drain()).resolves.toBeUndefined();

    expect(insert).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(String(errorSpy.mock.calls[0][0])).toContain("Failed to persist activity event");
  });

  it("returns synchronously before a delayed insert resolves; drain awaits it", async () => {
    const pending = deferred<ActivityEventRecord>();
    insert.mockReturnValue(pending.promise);

    const returned = service.record("user-1", VALID_REVIEW_RATING);
    expect(returned).toBeUndefined();
    expect(insert).toHaveBeenCalledTimes(1);

    let drained = false;
    const drainPromise = service.drain().then(() => {
      drained = true;
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(drained).toBe(false);

    pending.resolve(persistedRecord("user-1", VALID_REVIEW_RATING));
    await drainPromise;
    expect(drained).toBe(true);
  });

  it("drain resolves without rethrowing when a write rejects", async () => {
    const pending = deferred<ActivityEventRecord>();
    insert.mockReturnValue(pending.promise);

    service.record("user-1", VALID_REVIEW_RATING);
    const drainPromise = service.drain();
    pending.reject(new Error("partition missing"));

    await expect(drainPromise).resolves.toBeUndefined();
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });

  it("drain resolves immediately when nothing is in flight", async () => {
    await expect(service.drain()).resolves.toBeUndefined();
    expect(insert).not.toHaveBeenCalled();
  });

  it("tracks parallel emits independently and drain awaits all of them", async () => {
    const first = deferred<ActivityEventRecord>();
    const second = deferred<ActivityEventRecord>();
    insert.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);

    service.record("user-1", VALID_REVIEW_RATING);
    service.record("user-2", {
      type: "account_registered",
      payload: {},
    });

    let drained = false;
    const drainPromise = service.drain().then(() => {
      drained = true;
    });

    first.resolve(persistedRecord("user-1", VALID_REVIEW_RATING));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(drained).toBe(false);

    second.resolve(persistedRecord("user-2", { type: "account_registered", payload: {} }));
    await drainPromise;
    expect(drained).toBe(true);
    expect(insert).toHaveBeenCalledTimes(2);
  });
});
