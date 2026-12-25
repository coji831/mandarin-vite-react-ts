/**
 * @file apps/backend/src/modules/assistant/services/__tests__/learner-context.test.ts
 * @description Unit tests for the learner-context snapshot (Epic 43 / Story 43-04, AS12/C15). The builder is tested
 *   with injected fakes for its three sources: cold start (empty studied set), the studied set through
 *   `getStudiedSet`, scope applied, the ActivityEvent signal entries, a guest owner (no reads), and an invalid
 *   owner. A static check proves no Epic 44 E.5 route is referenced. The turn service is tested for the snapshot
 *   reaching the model input and for fail-open on a failed read. No wall-clock time is read.
 */
import { readFileSync } from "node:fs";
import { describe, it, expect, beforeEach } from "vitest";
import { ACTIVITY_EVENT_TYPES, type ActivityEventType } from "@mandarin/shared-types";
import { LearnerContextBuilder } from "../LearnerContextBuilder.js";
import { AssistantTurnService } from "../AssistantTurnService.js";
import { AssistantModelAdapter } from "../assistant-model.adapter.js";
import { InMemoryTurnEventBuffer } from "../turn-event-buffer.js";
import {
  emptyLearnerContextSnapshot,
  type LearnerContextSource,
  type LearnerStudyRow,
} from "../../types/learner-context.js";
import type { AssistantModelChunk, AssistantTurnInput } from "../../types/turns.js";
import type { ConversationOwner } from "../../types/conversation-memory.js";
import type { PhaseScope } from "../../../retrieval/index.js";
import { GuestConversationQuotaFixture } from "../../__tests__/guest-conversation-quota.fixture.js";

const USER: ConversationOwner = { userId: "user-1" };

/** Study-row source fake that counts its reads. */
class FakeStudyRows {
  calls = 0;
  constructor(private readonly rows: readonly LearnerStudyRow[] = []) {}
  async listStudyRows(_userId: string): Promise<readonly LearnerStudyRow[]> {
    this.calls += 1;
    return this.rows;
  }
}

/** Scope source fake that counts its reads. */
class FakeScope {
  calls = 0;
  constructor(private readonly scope: PhaseScope = {}) {}
  async getScope(_userId: string): Promise<PhaseScope> {
    this.calls += 1;
    return this.scope;
  }
}

/** Signal source fake that counts its reads. */
class FakeSignals {
  calls = 0;
  constructor(private readonly counts: Partial<Record<ActivityEventType, number>> = {}) {}
  async countEventsByType(_userId: string): Promise<Partial<Record<ActivityEventType, number>>> {
    this.calls += 1;
    return this.counts;
  }
}

function builderWith(
  studyRows: FakeStudyRows = new FakeStudyRows(),
  scope: FakeScope = new FakeScope(),
  signals: FakeSignals = new FakeSignals(),
): LearnerContextBuilder {
  return new LearnerContextBuilder({ studyRows, scope, signals });
}

describe("LearnerContextBuilder (Story 43-04)", () => {
  describe("cold start", () => {
    it("returns a valid empty snapshot for a learner with an empty studied set", async () => {
      const snapshot = await builderWith().build(USER);

      expect(snapshot.studiedItemKeys).toEqual([]);
      expect(snapshot.studiedCount).toBe(0);
      expect(snapshot.scope).toEqual({});
      expect(snapshot.signals.every((signal) => signal.count === 0)).toBe(true);
      expect(snapshot).toEqual(emptyLearnerContextSnapshot());
    });

    it("treats rows with no study count as not studied", async () => {
      const rows: LearnerStudyRow[] = [
        { itemType: "word", itemId: "w-1", studyCount: 0 },
        { itemType: "character", itemId: "好", studyCount: 0 },
      ];
      const snapshot = await builderWith(new FakeStudyRows(rows)).build(USER);

      expect(snapshot.studiedItemKeys).toEqual([]);
      expect(snapshot.studiedCount).toBe(0);
    });
  });

  describe("studied set", () => {
    it("keys studied items as itemType:itemId, sorted, and counts them", async () => {
      const rows: LearnerStudyRow[] = [
        { itemType: "word", itemId: "w-9", studyCount: 2 },
        { itemType: "character", itemId: "好", studyCount: 1 },
        { itemType: "word", itemId: "w-1", studyCount: 4 },
      ];
      const snapshot = await builderWith(new FakeStudyRows(rows)).build(USER);

      expect(snapshot.studiedItemKeys).toEqual(["character:好", "word:w-1", "word:w-9"]);
      expect(snapshot.studiedCount).toBe(3);
    });
  });

  describe("scope", () => {
    it("applies the PhaseScope the scope source returns, as a copy", async () => {
      const scope = { hskLevel: 2, grammarPhase: 1 };
      const snapshot = await builderWith(undefined, new FakeScope(scope)).build(USER);

      expect(snapshot.scope).toEqual({ hskLevel: 2, grammarPhase: 1 });
      expect(snapshot.scope).not.toBe(scope);
    });
  });

  describe("signals", () => {
    it("returns one zero-filled entry per ActivityEvent taxonomy member, in taxonomy order", async () => {
      const snapshot = await builderWith().build(USER);

      expect(snapshot.signals.map((signal) => signal.type)).toEqual([...ACTIVITY_EVENT_TYPES]);
      expect(snapshot.signals).toHaveLength(15);
    });

    it("carries the counts the signal source reports", async () => {
      const signals = new FakeSignals({ conversation_turn: 3, quiz_completed: 1 });
      const snapshot = await builderWith(undefined, undefined, signals).build(USER);

      const byType = new Map(snapshot.signals.map((signal) => [signal.type, signal.count]));
      expect(byType.get("conversation_turn")).toBe(3);
      expect(byType.get("quiz_completed")).toBe(1);
      expect(byType.get("review_rating")).toBe(0);
    });
  });

  describe("owners", () => {
    it("returns the empty snapshot for a guest without reading any source", async () => {
      const studyRows = new FakeStudyRows([{ itemType: "word", itemId: "w-1", studyCount: 1 }]);
      const scope = new FakeScope({ hskLevel: 1 });
      const signals = new FakeSignals({ conversation_turn: 9 });

      const snapshot = await builderWith(studyRows, scope, signals).build({
        guestKey: "guest-abc",
      });

      expect(snapshot).toEqual(emptyLearnerContextSnapshot());
      expect(studyRows.calls + scope.calls + signals.calls).toBe(0);
    });

    it("rejects a registered owner with an empty userId", async () => {
      await expect(builderWith().build({ userId: " " })).rejects.toThrow(
        "Failed to build learner context: userId must be non-empty",
      );
    });

    it("rejects a guest owner with an empty guestKey", async () => {
      await expect(builderWith().build({ guestKey: "" })).rejects.toThrow(
        "Failed to build learner context: guestKey must be non-empty",
      );
    });
  });

  describe("E.5 deferral (A33)", () => {
    it("references no Epic 44 E.5 route in the builder, its types or its repository", () => {
      const files = [
        new URL("../LearnerContextBuilder.ts", import.meta.url),
        new URL("../../types/learner-context.ts", import.meta.url),
        new URL("../../repositories/LearnerContextRepository.ts", import.meta.url),
      ];
      const e5Routes = ["/v1/review/due", "/v1/progress", "/v1/recommendations/weak"];
      for (const file of files) {
        const source = readFileSync(file, "utf8");
        for (const route of e5Routes) {
          expect(source.includes(route)).toBe(false);
        }
      }
    });
  });
});

/** Model that records each input it receives and streams one reply. */
class RecordingModelAdapter extends AssistantModelAdapter {
  inputs: AssistantTurnInput[] = [];
  async *streamTurn(input: AssistantTurnInput): AsyncIterable<AssistantModelChunk> {
    this.inputs.push(input);
    yield { kind: "text", text: "ok" };
    yield { kind: "usage", usage: { inputTokens: 1, outputTokens: 1 } };
  }
}

/** Waits until the background run has appended a terminal event for the turn. */
async function settle(buffer: InMemoryTurnEventBuffer, turnId: string): Promise<void> {
  for (let i = 0; i < 50; i += 1) {
    const events = await buffer.readAll(turnId);
    const last = events[events.length - 1];
    if (last && (last.payload.event === "done" || last.payload.event === "error")) return;
    await new Promise((resolve) => setTimeout(resolve, 1));
  }
  throw new Error("turn did not settle");
}

const TURN_ID = "22222222-3333-4444-8555-666666666666";

function turnServiceWith(
  buffer: InMemoryTurnEventBuffer,
  model: AssistantModelAdapter,
  learnerContext?: LearnerContextSource,
): AssistantTurnService {
  return new AssistantTurnService({
    buffer,
    model,
    quota: new GuestConversationQuotaFixture(),
    learnerContext,
    pollIntervalMs: 1,
    startWindowMs: 100,
    sleep: async () => {},
    newTurnId: () => TURN_ID,
  });
}

describe("AssistantTurnService learner context (Story 43-04)", () => {
  let buffer: InMemoryTurnEventBuffer;

  beforeEach(() => {
    buffer = new InMemoryTurnEventBuffer();
  });

  it("passes the built snapshot into the model input", async () => {
    const rows: LearnerStudyRow[] = [{ itemType: "word", itemId: "w-1", studyCount: 1 }];
    const model = new RecordingModelAdapter();
    const service = turnServiceWith(buffer, model, builderWith(new FakeStudyRows(rows)));

    await service.startTurn({ sessionId: "s-1", message: "hi" }, USER);
    await settle(buffer, TURN_ID);

    expect(model.inputs[0]?.learnerContext.studiedItemKeys).toEqual(["word:w-1"]);
    expect(model.inputs[0]?.learnerContext.studiedCount).toBe(1);
  });

  it("passes the empty snapshot when no learner-context source is configured", async () => {
    const model = new RecordingModelAdapter();
    await turnServiceWith(buffer, model).startTurn({ sessionId: "s-1", message: "hi" }, USER);
    await settle(buffer, TURN_ID);

    expect(model.inputs[0]?.learnerContext).toEqual(emptyLearnerContextSnapshot());
  });

  it("fails open to the empty snapshot when the snapshot read fails, and the turn still completes", async () => {
    const failing: LearnerContextSource = {
      build: async () => {
        throw new Error("signals gone");
      },
    };
    const model = new RecordingModelAdapter();
    await turnServiceWith(buffer, model, failing).startTurn(
      { sessionId: "s-1", message: "hi" },
      USER,
    );
    await settle(buffer, TURN_ID);

    expect(model.inputs[0]?.learnerContext).toEqual(emptyLearnerContextSnapshot());
    const events = await buffer.readAll(TURN_ID);
    expect(events[events.length - 1]?.payload.event).toBe("done");
  });
});
