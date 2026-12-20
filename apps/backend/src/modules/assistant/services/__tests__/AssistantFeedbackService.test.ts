/**
 * @file apps/backend/src/modules/assistant/services/__tests__/AssistantFeedbackService.test.ts
 * @description Note trimming to null and user-id binding for assistant feedback (Epic 42 /
 *   Story 42-6, D4). The store is an in-memory fake.
 */
import { describe, expect, it } from "vitest";
import type { FeedbackRequest } from "@mandarin/shared-types";
import {
  AssistantFeedbackService,
  createAssistantFeedbackService,
} from "../AssistantFeedbackService.js";
import type { AssistantFeedbackStore, NewAssistantFeedbackRow } from "../../types/feedback.js";

class InMemoryFeedbackStore implements AssistantFeedbackStore {
  readonly rows: NewAssistantFeedbackRow[] = [];

  async create(row: NewAssistantFeedbackRow): Promise<{ id: string }> {
    this.rows.push(row);
    return { id: `fb-${this.rows.length}` };
  }
}

describe("AssistantFeedbackService", () => {
  it("stores the trimmed note", async () => {
    const store = new InMemoryFeedbackStore();
    const service = new AssistantFeedbackService(store);
    const body: FeedbackRequest = { explainId: "row-1", note: "  Wrong tone  " };

    const response = await service.submit("user-1", body);

    expect(store.rows).toEqual([{ userId: "user-1", explainId: "row-1", note: "Wrong tone" }]);
    expect(response).toEqual({ accepted: true });
  });

  it("stores a whitespace-only note as null", async () => {
    const store = new InMemoryFeedbackStore();

    await new AssistantFeedbackService(store).submit("user-1", {
      explainId: "row-1",
      note: "   \t ",
    });

    expect(store.rows[0].note).toBeNull();
  });

  it("stores an empty note as null", async () => {
    const store = new InMemoryFeedbackStore();

    await new AssistantFeedbackService(store).submit("user-1", { explainId: "row-1", note: "" });

    expect(store.rows[0].note).toBeNull();
  });

  it("stores a null note when the note is omitted", async () => {
    const store = new InMemoryFeedbackStore();

    await new AssistantFeedbackService(store).submit("user-1", { explainId: "row-1" });

    expect(store.rows[0].note).toBeNull();
  });

  it("binds the row to the userId passed in, not to any identity in the body", async () => {
    const store = new InMemoryFeedbackStore();
    const body = { explainId: "row-1", note: "ok", userId: "attacker" } as FeedbackRequest;

    await new AssistantFeedbackService(store).submit("user-authenticated", body);

    expect(store.rows[0].userId).toBe("user-authenticated");
    expect(store.rows[0]).not.toHaveProperty("userId", "attacker");
  });

  it("is created by createAssistantFeedbackService against the given store", async () => {
    const store = new InMemoryFeedbackStore();

    await createAssistantFeedbackService(store).submit("user-2", { explainId: "row-2" });

    expect(store.rows).toEqual([{ userId: "user-2", explainId: "row-2", note: null }]);
  });
});
