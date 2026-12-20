/**
 * @file apps/backend/src/modules/assistant/services/__tests__/assistant-activity.test.ts
 * @description Tests for the P6 conversation activity events and T20 leg-1 sample tags (Epic 43 / Story 43-06).
 *   Covers the tag and content mappings, the emitter payload shapes, the fail-open writer, the guest skip,
 *   and the turn path through `AssistantTurnService`: each of the four events is emitted at its point, a
 *   failing writer does not fail the turn, and no payload carries message or reply text.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import type { ActivityEventInput } from "@mandarin/shared-types";
import {
  AssistantActivityEmitter,
  conversationContentEvents,
  conversationTurnTags,
  registeredUserIdOf,
} from "../assistant-activity.js";
import type { AssistantActivityRecorder } from "../../types/activity.js";
import { AssistantTurnService } from "../AssistantTurnService.js";
import { AssistantModelAdapter } from "../assistant-model.adapter.js";
import { InMemoryTurnEventBuffer } from "../turn-event-buffer.js";
import { InMemoryConversationMemoryStore } from "../conversation-memory.store.js";
import { AssistantToolRunner } from "../assistant-tools.js";
import type { AssistantToolResult } from "../../types/tools.js";
import type {
  AssistantModelChunk,
  AssistantTurnInput,
  StoredTurnEvent,
} from "../../types/turns.js";
import type { ConversationOwner } from "../../types/conversation-memory.js";
import type { Retriever, RetrievalResult } from "../../../retrieval/index.js";
import { GuestConversationQuotaFixture } from "../../__tests__/guest-conversation-quota.fixture.js";

const TURN_ID = "11111111-2222-4333-8444-555555555555";
const OWNER: ConversationOwner = { userId: "user-1" };
const GUEST: ConversationOwner = { guestKey: "guest-abc" };
const SESSION = "s-1";
const MESSAGE = "secret learner words please do not record";
const REPLY_TEXT = "private assistant reply body";

const hitsResult: AssistantToolResult = {
  callId: "c1",
  name: "search_content",
  status: "hits",
  hits: [
    { contentId: "gr_0001", kind: "grammar", score: 1, matchedBy: "content_id" },
    { contentId: "w_00001", kind: "word", score: 1, matchedBy: "pinyin" },
    { contentId: "w_00001", kind: "word", score: 0.5, matchedBy: "bm25" },
  ],
};

const lowResult: AssistantToolResult = {
  callId: "c2",
  name: "search_content",
  status: "low_confidence",
  candidates: [{ contentId: "w_00009", kind: "word", score: 0.2, matchedBy: "bm25" }],
};

class ScriptedModelAdapter extends AssistantModelAdapter {
  constructor(private readonly chunks: AssistantModelChunk[]) {
    super();
  }

  async *streamTurn(_input: AssistantTurnInput): AsyncIterable<AssistantModelChunk> {
    for (const chunk of this.chunks) yield chunk;
  }
}

function textChunks(): AssistantModelChunk[] {
  return [
    { kind: "text", text: REPLY_TEXT },
    { kind: "usage", usage: { inputTokens: 3, outputTokens: 4 } },
  ];
}

function retrieverReturning(result: RetrievalResult): Retriever {
  return { retrieve: async () => result };
}

const highRetrieval: RetrievalResult = {
  hits: [{ contentId: "w_00001", kind: "word", score: 1, matchedBy: "pinyin" }],
  confidence: "high",
  candidates: [],
};

interface SpyRecorder extends AssistantActivityRecorder {
  record: AssistantActivityRecorder["record"] & {
    mock: { calls: [string, ActivityEventInput][] };
    mockClear: () => void;
  };
}

function makeRecorder(): SpyRecorder {
  const spy = vi.fn<(userId: string, event: ActivityEventInput) => void>();
  return { record: spy as unknown as SpyRecorder["record"] };
}

function recordedEvents(recorder: SpyRecorder): ActivityEventInput[] {
  return recorder.record.mock.calls.map(([, event]) => event);
}

async function settle(buffer: InMemoryTurnEventBuffer): Promise<StoredTurnEvent[]> {
  for (let i = 0; i < 100; i += 1) {
    const events = await buffer.readAll(TURN_ID);
    const last = events[events.length - 1];
    if (last && (last.payload.event === "done" || last.payload.event === "error")) return events;
    await new Promise((resolve) => setTimeout(resolve, 1));
  }
  throw new Error("turn did not settle");
}

describe("conversationTurnTags (T20 leg-1 sample tags)", () => {
  it("is high confidence only when a tool returned a confident hit", () => {
    expect(conversationTurnTags([hitsResult])).toEqual({ lowConfidence: false, redirect: false });
  });

  it("is low confidence with no tool call", () => {
    expect(conversationTurnTags([])).toEqual({ lowConfidence: true, redirect: false });
  });

  it("is low confidence when results are only candidates or unavailable", () => {
    const unavailable: AssistantToolResult = {
      callId: "c3",
      name: "search_content",
      status: "unavailable",
      message: "Failed to retrieve content: answer without retrieved context",
    };
    expect(conversationTurnTags([lowResult, unavailable])).toEqual({
      lowConfidence: true,
      redirect: false,
    });
  });
});

describe("conversationContentEvents (topic_coverage and vocab_produced)", () => {
  it("maps confident grammar hits to topic_coverage and word hits to vocab_produced, once each", () => {
    expect(conversationContentEvents([hitsResult])).toEqual([
      { type: "topic_coverage", payload: { topicId: "gr_0001" } },
      { type: "vocab_produced", payload: { vocabId: "w_00001" } },
    ]);
  });

  it("emits nothing for low-confidence candidates", () => {
    expect(conversationContentEvents([lowResult])).toEqual([]);
  });
});

describe("registeredUserIdOf", () => {
  it("returns the userId for a registered owner and undefined for a guest", () => {
    expect(registeredUserIdOf(OWNER)).toBe("user-1");
    expect(registeredUserIdOf(GUEST)).toBeUndefined();
  });
});

describe("AssistantActivityEmitter", () => {
  it("writes conversation_started with the session id only", () => {
    const recorder = makeRecorder();
    new AssistantActivityEmitter(recorder).conversationStarted(OWNER, SESSION);
    expect(recorder.record).toHaveBeenCalledWith("user-1", {
      type: "conversation_started",
      payload: { sessionId: SESSION },
    });
  });

  it("writes conversation_turn with the T20 tags, then the content events", () => {
    const recorder = makeRecorder();
    new AssistantActivityEmitter(recorder).turnCompleted(OWNER, SESSION, 2, [hitsResult]);
    expect(recordedEvents(recorder)).toEqual([
      {
        type: "conversation_turn",
        payload: { sessionId: SESSION, turnIndex: 2, lowConfidence: false, redirect: false },
      },
      { type: "topic_coverage", payload: { topicId: "gr_0001" } },
      { type: "vocab_produced", payload: { vocabId: "w_00001" } },
    ]);
  });

  it("never records for a guest owner", () => {
    const recorder = makeRecorder();
    const emitter = new AssistantActivityEmitter(recorder);
    emitter.conversationStarted(GUEST, SESSION);
    emitter.turnCompleted(GUEST, SESSION, 0, [hitsResult]);
    expect(recorder.record).not.toHaveBeenCalled();
  });

  it("does not throw when the recorder throws (fail-open)", () => {
    const recorder: AssistantActivityRecorder = {
      record: () => {
        throw new Error("activity down");
      },
    };
    const emitter = new AssistantActivityEmitter(recorder);
    expect(() => emitter.conversationStarted(OWNER, SESSION)).not.toThrow();
    expect(() => emitter.turnCompleted(OWNER, SESSION, 0, [hitsResult])).not.toThrow();
  });
});

describe("AssistantTurnService activity emission", () => {
  let buffer: InMemoryTurnEventBuffer;

  beforeEach(() => {
    buffer = new InMemoryTurnEventBuffer();
  });

  function makeService(
    options: {
      model?: AssistantModelAdapter;
      activity?: AssistantActivityRecorder;
      memory?: InMemoryConversationMemoryStore;
      retriever?: Retriever;
    } = {},
  ): AssistantTurnService {
    const tools = options.retriever ? new AssistantToolRunner(options.retriever) : undefined;
    return new AssistantTurnService({
      buffer,
      model: options.model ?? new ScriptedModelAdapter(textChunks()),
      quota: new GuestConversationQuotaFixture(),
      memory: options.memory,
      tools,
      activity: options.activity,
      pollIntervalMs: 1,
      startWindowMs: 100,
      sleep: async () => {},
      newTurnId: () => TURN_ID,
    });
  }

  it("emits conversation_started and a low-confidence conversation_turn on the first turn", async () => {
    const recorder = makeRecorder();
    const service = makeService({ activity: recorder });

    await service.startTurn({ sessionId: SESSION, message: MESSAGE }, OWNER);
    const events = await settle(buffer);

    expect(recordedEvents(recorder)).toEqual([
      { type: "conversation_started", payload: { sessionId: SESSION } },
      {
        type: "conversation_turn",
        payload: { sessionId: SESSION, turnIndex: 0, lowConfidence: true, redirect: false },
      },
    ]);
    expect(events[events.length - 1]?.payload.event).toBe("done");
  });

  it("does not emit conversation_started again when the session has history", async () => {
    const recorder = makeRecorder();
    const memory = new InMemoryConversationMemoryStore();
    await memory.append(
      `assistant:conv:u:user-1:${SESSION}`,
      [
        { role: "user", content: "earlier question" },
        { role: "assistant", content: "earlier answer" },
      ],
      3600,
    );
    const service = makeService({ activity: recorder, memory });

    await service.startTurn({ sessionId: SESSION, message: MESSAGE }, OWNER);
    await settle(buffer);

    expect(recordedEvents(recorder)).toEqual([
      {
        type: "conversation_turn",
        payload: { sessionId: SESSION, turnIndex: 1, lowConfidence: true, redirect: false },
      },
    ]);
  });

  it("emits topic_coverage and vocab_produced from a confident retrieval hit", async () => {
    const recorder = makeRecorder();
    const model = new ScriptedModelAdapter([
      {
        kind: "tool_call",
        call: { callId: "c1", name: "search_content", arguments: { text: "x", kind: "any" } },
      },
      { kind: "usage", usage: { inputTokens: 1, outputTokens: 1 } },
      ...textChunks(),
    ]);
    const service = makeService({
      model,
      activity: recorder,
      retriever: retrieverReturning(highRetrieval),
    });

    await service.startTurn({ sessionId: SESSION, message: MESSAGE }, OWNER);
    await settle(buffer);

    const types = recordedEvents(recorder).map((event) => event.type);
    expect(types).toEqual(["conversation_started", "conversation_turn", "vocab_produced"]);
    expect(recordedEvents(recorder)[1]).toEqual({
      type: "conversation_turn",
      payload: { sessionId: SESSION, turnIndex: 0, lowConfidence: false, redirect: false },
    });
  });

  it("does not fail the turn when the activity writer throws", async () => {
    const recorder: AssistantActivityRecorder = {
      record: () => {
        throw new Error("activity down");
      },
    };
    const service = makeService({ activity: recorder });

    await service.startTurn({ sessionId: SESSION, message: MESSAGE }, OWNER);
    const events = await settle(buffer);

    expect(events.map((event) => event.payload.event)).toEqual(["token", "done"]);
  });

  it("emits nothing for a guest turn", async () => {
    const recorder = makeRecorder();
    const service = makeService({ activity: recorder });

    await service.startTurn({ sessionId: SESSION, message: MESSAGE }, GUEST);
    await settle(buffer);

    expect(recorder.record).not.toHaveBeenCalled();
  });

  it("carries no message or reply text in any recorded payload", async () => {
    const recorder = makeRecorder();
    const model = new ScriptedModelAdapter([
      {
        kind: "tool_call",
        call: { callId: "c1", name: "search_content", arguments: { text: "x", kind: "any" } },
      },
      ...textChunks(),
    ]);
    const service = makeService({
      model,
      activity: recorder,
      retriever: retrieverReturning(highRetrieval),
    });

    await service.startTurn({ sessionId: SESSION, message: MESSAGE }, OWNER);
    await settle(buffer);

    const serialized = JSON.stringify(recordedEvents(recorder));
    expect(serialized).not.toContain(MESSAGE);
    expect(serialized).not.toContain(REPLY_TEXT);
    expect(recorder.record.mock.calls.length).toBeGreaterThan(0);
  });
});
