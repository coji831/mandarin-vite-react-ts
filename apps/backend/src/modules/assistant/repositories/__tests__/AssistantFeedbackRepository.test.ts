/**
 * @file apps/backend/src/modules/assistant/repositories/__tests__/AssistantFeedbackRepository.test.ts
 * @description Row mapping and error wrapping for the assistant feedback store (Epic 42 /
 *   Story 42-6). Prisma is mocked; no database is touched.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const assistantFeedback = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: { assistantFeedback },
}));

import { AssistantFeedbackRepository } from "../AssistantFeedbackRepository.js";

describe("AssistantFeedbackRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates one row with the user, explain id and note, and returns only its id", async () => {
    assistantFeedback.create.mockResolvedValue({ id: "fb-1" });

    const stored = await new AssistantFeedbackRepository().create({
      userId: "user-1",
      explainId: "row-9",
      note: "Wrong pinyin",
    });

    expect(assistantFeedback.create).toHaveBeenCalledWith({
      data: { userId: "user-1", explainId: "row-9", note: "Wrong pinyin" },
      select: { id: true },
    });
    expect(stored).toEqual({ id: "fb-1" });
  });

  it("stores a null note as null", async () => {
    assistantFeedback.create.mockResolvedValue({ id: "fb-2" });

    await new AssistantFeedbackRepository().create({
      userId: "user-1",
      explainId: "row-9",
      note: null,
    });

    expect(assistantFeedback.create).toHaveBeenCalledWith({
      data: { userId: "user-1", explainId: "row-9", note: null },
      select: { id: true },
    });
  });

  it("wraps a database failure with a Failed to message", async () => {
    assistantFeedback.create.mockRejectedValue(new Error("db down"));

    await expect(
      new AssistantFeedbackRepository().create({ userId: "u", explainId: "e", note: null }),
    ).rejects.toThrow("Failed to insert assistant feedback row");
  });
});
