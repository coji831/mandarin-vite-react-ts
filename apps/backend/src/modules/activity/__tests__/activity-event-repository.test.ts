/**
 * @file apps/backend/src/modules/activity/__tests__/activity-event-repository.test.ts
 * @description Focused repository test for the server-time anchor insert
 *   (Epic 32 / Stories 32-3, 32-4): `ActivityEventRepository.insert` calls
 *   `prisma.activityEvent.create` with `{ data: { type, userId, payload } }`
 *   and NO `createdAt` key, maps the returned row's `createdAt` to ISO-8601 on
 *   the `ActivityEventRecord`, and forwards the parsed event payload rather
 *   than the raw input.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ActivityEventInput, ActivityEventRecord } from "@mandarin/shared-types";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
}));

vi.mock("../../../shared/infrastructure/database/client.js", () => ({
  prisma: {
    activityEvent: { create: mocks.create },
  },
}));

import { ActivityEventRepository } from "../repositories/ActivityEventRepository.js";
import { parseActivityEvent } from "../schemas/activity-event.schema.js";

describe("ActivityEventRepository server-time anchor insert (Stories 32-3 / 32-4)", () => {
  let repository: ActivityEventRepository;
  const rowCreatedAt = new Date("2026-12-17T12:34:56.789Z");

  beforeEach(() => {
    mocks.create.mockReset();
    repository = new ActivityEventRepository();
  });

  it("insert omits createdAt from the create data and maps row.createdAt to ISO", async () => {
    const event: ActivityEventInput = {
      type: "review_rating",
      payload: {
        itemType: "vocab",
        itemId: "word-1",
        rating: "good",
        source: "srs",
        responseMs: 1200,
      },
    };
    mocks.create.mockResolvedValue({
      id: "evt-1",
      type: "review_rating",
      userId: "user-1",
      payload: event.payload,
      createdAt: rowCreatedAt,
    });

    const record: ActivityEventRecord = await repository.insert("user-1", event);

    expect(mocks.create).toHaveBeenCalledTimes(1);
    expect(mocks.create).toHaveBeenCalledWith({
      data: {
        type: "review_rating",
        userId: "user-1",
        payload: event.payload,
      },
    });

    const createArg = mocks.create.mock.calls[0][0] as { data: Record<string, unknown> };
    expect(Object.keys(createArg.data).sort()).toEqual(["payload", "type", "userId"]);
    expect(createArg.data).not.toHaveProperty("createdAt");

    expect(record).toEqual({
      id: "evt-1",
      type: "review_rating",
      userId: "user-1",
      payload: event.payload,
      createdAt: rowCreatedAt.toISOString(),
    });
    expect(record.createdAt).toBe("2026-12-17T12:34:56.789Z");
  });

  it("insert persists the parsed event payload rather than the raw input", async () => {
    const rawInput = {
      type: "quiz_completed",
      payload: {
        quizType: "pinyin",
        passed: true,
        totalScore: 8,
        maxScore: 10,
        accuracy: 0.8,
        responseMs: 4500,
      },
    };
    const parsed = parseActivityEvent(rawInput);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    mocks.create.mockResolvedValue({
      id: "evt-2",
      type: parsed.data.type,
      userId: "user-2",
      payload: parsed.data.payload,
      createdAt: rowCreatedAt,
    });

    await repository.insert("user-2", parsed.data);

    const createArg = mocks.create.mock.calls[0][0] as {
      data: { type: string; userId: string; payload: unknown };
    };
    expect(createArg.data.payload).toEqual(parsed.data.payload);
    expect(createArg.data.payload).toBe(parsed.data.payload);
    expect(createArg.data.payload).not.toBe(rawInput.payload);
  });
});
