/**
 * @file apps/backend/src/modules/assistant/nest/__tests__/assistant-turns.controller.test.ts
 * @description Controller tests for the assistant turn transport (Epic 43 / Story 43-01): body and
 *   turn-id validation, `Last-Event-ID` parsing, the POST response, the SSE event shapes and `id`
 *   lines, and the guard and route metadata. The turn service is a typed fake.
 */
import { describe, it, expect } from "vitest";
import { BadRequestException, InternalServerErrorException } from "@nestjs/common";
import { lastValueFrom, toArray } from "rxjs";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { OptionalAuthGuard } from "../../../../nest/guards/optional-auth.guard.js";
import { AssistantTurnsController } from "../assistant-turns.controller.js";
import {
  parseLastEventId,
  parseStartTurnBody,
  parseTurnId,
  toMessageEvent,
} from "../assistant-turns.controller.js";
import { AssistantTurnService } from "../../services/AssistantTurnService.js";
import type { StartTurnRequest, StartTurnResponse, TurnStreamItem } from "../../types/turns.js";

const GUARDS_METADATA = "__guards__";
const HTTP_CODE_METADATA = "__httpCode__";
const TURN_ID = "11111111-2222-4333-8444-555555555555";

/** Service fake: records the start request and replays scripted items. */
class FakeTurnService {
  started: StartTurnRequest[] = [];
  replayCalls: Array<{ turnId: string; afterSeq: number }> = [];
  items: TurnStreamItem[] = [];
  failStart = false;

  async startTurn(request: StartTurnRequest): Promise<StartTurnResponse> {
    if (this.failStart) throw new Error("boundary down");
    this.started.push(request);
    return { turnId: TURN_ID };
  }

  async *replay(turnId: string, afterSeq: number): AsyncGenerator<TurnStreamItem> {
    this.replayCalls.push({ turnId, afterSeq });
    for (const item of this.items) {
      yield item;
    }
  }
}

function makeController(service: FakeTurnService): AssistantTurnsController {
  return new AssistantTurnsController(service as unknown as AssistantTurnService);
}

describe("parseStartTurnBody", () => {
  it("accepts sessionId and message", () => {
    expect(parseStartTurnBody({ sessionId: "s-1", message: "hello" })).toEqual({
      sessionId: "s-1",
      message: "hello",
    });
  });

  it("rejects a non-object body", () => {
    expect(() => parseStartTurnBody("nope")).toThrow(BadRequestException);
  });

  it("rejects an unknown field", () => {
    expect(() => parseStartTurnBody({ sessionId: "s", message: "m", extra: 1 })).toThrow(
      /unknown field "extra"/,
    );
  });

  it("rejects an empty or missing sessionId", () => {
    expect(() => parseStartTurnBody({ sessionId: "  ", message: "m" })).toThrow(
      /sessionId must be a non-empty string/,
    );
    expect(() => parseStartTurnBody({ message: "m" })).toThrow(BadRequestException);
  });

  it("rejects a sessionId over 128 characters", () => {
    expect(() => parseStartTurnBody({ sessionId: "x".repeat(129), message: "m" })).toThrow(
      /128 characters or fewer/,
    );
  });

  it("rejects an empty message and a message over 2000 characters", () => {
    expect(() => parseStartTurnBody({ sessionId: "s", message: "" })).toThrow(
      /message must be a non-empty string/,
    );
    expect(() => parseStartTurnBody({ sessionId: "s", message: "x".repeat(2001) })).toThrow(
      /2000 characters or fewer/,
    );
  });
});

describe("parseTurnId", () => {
  it("accepts a UUID", () => {
    expect(parseTurnId(TURN_ID)).toBe(TURN_ID);
  });

  it("rejects a non-UUID", () => {
    expect(() => parseTurnId("not-a-turn")).toThrow(/turnId must be a UUID/);
  });
});

describe("parseLastEventId", () => {
  it("is 0 when the header is absent or empty", () => {
    expect(parseLastEventId(undefined)).toBe(0);
    expect(parseLastEventId("")).toBe(0);
  });

  it("returns the cursor for a non-negative integer", () => {
    expect(parseLastEventId("7")).toBe(7);
    expect(parseLastEventId("0")).toBe(0);
  });

  it("rejects a negative, fractional or non-numeric value", () => {
    expect(() => parseLastEventId("-1")).toThrow(BadRequestException);
    expect(() => parseLastEventId("1.5")).toThrow(BadRequestException);
    expect(() => parseLastEventId("abc")).toThrow(/Last-Event-ID must be a non-negative integer/);
  });
});

describe("toMessageEvent", () => {
  it("maps a stored event to a named SSE message with its id", () => {
    expect(
      toMessageEvent({
        seq: 3,
        payload: { event: "token", data: { turnId: TURN_ID, text: "hi" } },
      }),
    ).toEqual({ type: "token", data: { turnId: TURN_ID, text: "hi" }, id: "3" });
  });

  it("omits the id for a synthetic item", () => {
    const message = toMessageEvent({
      seq: null,
      payload: { event: "error", data: { code: "TURN_NOT_FOUND", message: "m" } },
    });
    expect(message).toEqual({
      type: "error",
      data: { code: "TURN_NOT_FOUND", message: "m" },
    });
    expect("id" in message).toBe(false);
  });
});

describe("AssistantTurnsController", () => {
  describe("POST /v1/assistant/turns", () => {
    it("returns the turn id from the service", async () => {
      const service = new FakeTurnService();
      const controller = makeController(service);

      const result = await controller.startTurn({ sessionId: "s-1", message: "hello" });

      expect(result).toEqual({ turnId: TURN_ID });
      expect(service.started).toEqual([{ sessionId: "s-1", message: "hello" }]);
    });

    it("rejects an invalid body before the service runs", async () => {
      const service = new FakeTurnService();
      const controller = makeController(service);

      await expect(controller.startTurn({ sessionId: "s-1" })).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(service.started).toEqual([]);
    });

    it("maps an unexpected service failure to a 500 with a {code, message} body", async () => {
      const service = new FakeTurnService();
      service.failStart = true;
      const controller = makeController(service);

      await expect(controller.startTurn({ sessionId: "s-1", message: "m" })).rejects.toMatchObject({
        response: { code: "INTERNAL_ERROR", message: "Failed to start assistant turn" },
      });
      await expect(controller.startTurn({ sessionId: "s-1", message: "m" })).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
    });

    it("is guarded by OptionalAuthGuard and answers 202", () => {
      const guards = Reflect.getMetadata(
        GUARDS_METADATA,
        AssistantTurnsController.prototype.startTurn,
      ) as unknown[];
      expect(guards).toContain(OptionalAuthGuard);
      expect(
        Reflect.getMetadata(HTTP_CODE_METADATA, AssistantTurnsController.prototype.startTurn),
      ).toBe(202);
    });
  });

  describe("GET /v1/assistant/turns/:turnId/events", () => {
    it("streams the replayed events as named SSE messages in order", async () => {
      const service = new FakeTurnService();
      service.items = [
        { seq: 1, payload: { event: "token", data: { turnId: TURN_ID, text: "a" } } },
        {
          seq: 2,
          payload: {
            event: "done",
            data: { turnId: TURN_ID, usage: { inputTokens: 1, outputTokens: 1 } },
          },
        },
      ];
      const controller = makeController(service);

      const messages = await lastValueFrom(
        controller.streamTurnEvents(TURN_ID, undefined).pipe(toArray()),
      );

      expect(messages).toEqual([
        { type: "token", data: { turnId: TURN_ID, text: "a" }, id: "1" },
        {
          type: "done",
          data: { turnId: TURN_ID, usage: { inputTokens: 1, outputTokens: 1 } },
          id: "2",
        },
      ]);
      expect(service.replayCalls).toEqual([{ turnId: TURN_ID, afterSeq: 0 }]);
    });

    it("passes the Last-Event-ID cursor to the replay", async () => {
      const service = new FakeTurnService();
      const controller = makeController(service);

      await lastValueFrom(controller.streamTurnEvents(TURN_ID, "4").pipe(toArray()));

      expect(service.replayCalls).toEqual([{ turnId: TURN_ID, afterSeq: 4 }]);
    });

    it("rejects an invalid turn id or Last-Event-ID before streaming", () => {
      const controller = makeController(new FakeTurnService());

      expect(() => controller.streamTurnEvents("bad", undefined)).toThrow(BadRequestException);
      expect(() => controller.streamTurnEvents(TURN_ID, "x")).toThrow(BadRequestException);
    });
  });
});
