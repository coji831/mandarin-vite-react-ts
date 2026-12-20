/**
 * @file apps/backend/src/modules/assistant/services/__tests__/AssistantTurnService.test.ts
 * @description Unit tests for `AssistantTurnService` (Epic 43 / Story 43-01): the stream event shapes,
 *   replay after a `Last-Event-ID` cursor, reconnect after the terminal event, unknown turns, model
 *   failure after partial tokens, and buffer read failures. Clock, sleep and turn id are injected, so no
 *   wall-clock time is read.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { AssistantTurnService, TURN_ERROR_CODES } from "../AssistantTurnService.js";
import { AssistantModelAdapter, FakeAssistantModelAdapter } from "../assistant-model.adapter.js";
import { InMemoryTurnEventBuffer, TurnEventBuffer } from "../turn-event-buffer.js";
import type {
  AssistantModelChunk,
  AssistantTurnInput,
  StoredTurnEvent,
  TurnStreamItem,
} from "../../types/turns.js";

const TURN_ID = "11111111-2222-4333-8444-555555555555";

/** Model that emits the given chunks, then optionally throws. */
class ScriptedModelAdapter extends AssistantModelAdapter {
  constructor(
    private readonly chunks: AssistantModelChunk[],
    private readonly failAfterChunks = false,
  ) {
    super();
  }

  async *streamTurn(_input: AssistantTurnInput): AsyncIterable<AssistantModelChunk> {
    for (const chunk of this.chunks) {
      yield chunk;
    }
    if (this.failAfterChunks) {
      throw new Error("model down");
    }
  }
}

/** Buffer whose reads always fail. */
class FailingReadBuffer extends TurnEventBuffer {
  readonly kind = "memory" as const;
  async append(): Promise<void> {}
  async readAll(): Promise<StoredTurnEvent[]> {
    throw new Error("redis gone");
  }
}

async function collect(
  service: AssistantTurnService,
  turnId: string,
  afterSeq = 0,
): Promise<TurnStreamItem[]> {
  const items: TurnStreamItem[] = [];
  for await (const item of service.replay(turnId, afterSeq)) {
    items.push(item);
  }
  return items;
}

function makeService(
  buffer: TurnEventBuffer,
  model: AssistantModelAdapter,
  options: { now?: () => number } = {},
): AssistantTurnService {
  return new AssistantTurnService({
    buffer,
    model,
    pollIntervalMs: 1,
    startWindowMs: 100,
    now: options.now,
    sleep: async () => {},
    newTurnId: () => TURN_ID,
  });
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

describe("AssistantTurnService", () => {
  let buffer: InMemoryTurnEventBuffer;

  beforeEach(() => {
    buffer = new InMemoryTurnEventBuffer();
  });

  describe("startTurn", () => {
    it("returns the turn id and streams token then done events with sequences", async () => {
      const service = makeService(buffer, new FakeAssistantModelAdapter());

      const started = await service.startTurn({ sessionId: "s-1", message: "hello there" });
      expect(started).toEqual({ turnId: TURN_ID });
      await settle(buffer, TURN_ID);

      const items = await collect(service, TURN_ID);
      const tokenTexts = items.flatMap((item) =>
        item.payload.event === "token" ? [item.payload.data.text] : [],
      );
      expect(tokenTexts.join("")).toBe("This is a skeleton reply.");
      expect(items.map((item) => item.seq)).toEqual(items.map((_, index) => index + 1));

      const done = items[items.length - 1];
      expect(done?.payload).toEqual({
        event: "done",
        data: { turnId: TURN_ID, usage: { inputTokens: 2, outputTokens: 5 } },
      });
    });

    it("emits token payloads carrying the turn id and text", async () => {
      const service = makeService(buffer, new ScriptedModelAdapter([{ kind: "text", text: "Hi" }]));
      await service.startTurn({ sessionId: "s-1", message: "x" });
      await settle(buffer, TURN_ID);

      const items = await collect(service, TURN_ID);
      expect(items[0]?.payload).toEqual({ event: "token", data: { turnId: TURN_ID, text: "Hi" } });
    });
  });

  describe("replay with Last-Event-ID", () => {
    it("replays only the events after the cursor", async () => {
      const service = makeService(
        buffer,
        new ScriptedModelAdapter([
          { kind: "text", text: "a" },
          { kind: "text", text: "b" },
          { kind: "text", text: "c" },
          { kind: "usage", usage: { inputTokens: 1, outputTokens: 3 } },
        ]),
      );
      await service.startTurn({ sessionId: "s-1", message: "x" });
      await settle(buffer, TURN_ID);

      const resumed = await collect(service, TURN_ID, 2);
      expect(resumed.map((item) => item.seq)).toEqual([3, 4]);
      expect(resumed.map((item) => item.payload.event)).toEqual(["token", "done"]);
    });

    it("yields nothing when a reconnect arrives after the terminal event", async () => {
      const service = makeService(buffer, new FakeAssistantModelAdapter());
      await service.startTurn({ sessionId: "s-1", message: "x" });
      await settle(buffer, TURN_ID);

      const all = await collect(service, TURN_ID);
      const lastSeq = all[all.length - 1]?.seq ?? 0;
      expect(await collect(service, TURN_ID, lastSeq)).toEqual([]);
    });

    it("streams live events from a turn still in progress until the terminal event", async () => {
      let releaseFirst: (() => void) | undefined;
      const gate = new Promise<void>((resolve) => {
        releaseFirst = resolve;
      });
      const model: AssistantModelAdapter = {
        async *streamTurn(): AsyncIterable<AssistantModelChunk> {
          yield { kind: "text", text: "first" };
          await gate;
          yield { kind: "text", text: "second" };
          yield { kind: "usage", usage: { inputTokens: 0, outputTokens: 2 } };
        },
      } as AssistantModelAdapter;
      const service = new AssistantTurnService({
        buffer,
        model,
        pollIntervalMs: 1,
        startWindowMs: 10_000,
        newTurnId: () => TURN_ID,
      });
      await service.startTurn({ sessionId: "s-1", message: "x" });

      const seen: string[] = [];
      const reader = (async () => {
        for await (const item of service.replay(TURN_ID, 0)) {
          seen.push(item.payload.event);
        }
      })();
      await new Promise((resolve) => setTimeout(resolve, 5));
      releaseFirst?.();
      await reader;

      expect(seen).toEqual(["token", "token", "done"]);
    });
  });

  describe("unknown turn", () => {
    it("reports TURN_NOT_FOUND as a synthetic item with no sequence once the start window passes", async () => {
      let clock = 0;
      const service = makeService(buffer, new FakeAssistantModelAdapter(), { now: () => clock });
      const pending = collect(service, "99999999-9999-4999-8999-999999999999");
      clock = 1_000_000;
      const items = await pending;

      expect(items).toEqual([
        {
          seq: null,
          payload: {
            event: "error",
            data: {
              code: TURN_ERROR_CODES.turnNotFound,
              message: "Failed to stream turn events: turn not found",
            },
          },
        },
      ]);
    });
  });

  describe("expired replay buffer", () => {
    it("ends a reconnect past cursor zero with TURN_NOT_FOUND when the buffer has expired", async () => {
      const service = makeService(buffer, new FakeAssistantModelAdapter());
      const items = await collect(service, TURN_ID, 2);

      expect(items).toEqual([
        {
          seq: null,
          payload: {
            event: "error",
            data: {
              code: TURN_ERROR_CODES.turnNotFound,
              message: "Failed to stream turn events: turn not found",
            },
          },
        },
      ]);
    });
  });

  describe("failures", () => {
    it("keeps partial tokens and ends with an error event, never done", async () => {
      const service = makeService(
        buffer,
        new ScriptedModelAdapter([{ kind: "text", text: "partial" }], true),
      );
      await service.startTurn({ sessionId: "s-1", message: "x" });
      await settle(buffer, TURN_ID);

      const items = await collect(service, TURN_ID);
      expect(items.map((item) => item.payload.event)).toEqual(["token", "error"]);
      expect(items[1]?.payload).toEqual({
        event: "error",
        data: {
          code: TURN_ERROR_CODES.modelFailure,
          message: "Failed to generate assistant turn",
        },
      });
    });

    it("reports a buffer read failure as a STREAM_FAILED error item", async () => {
      const service = makeService(new FailingReadBuffer(), new FakeAssistantModelAdapter());
      const items = await collect(service, TURN_ID);

      expect(items).toEqual([
        {
          seq: null,
          payload: {
            event: "error",
            data: {
              code: TURN_ERROR_CODES.streamFailure,
              message: "Failed to read turn events",
            },
          },
        },
      ]);
    });
  });
});
