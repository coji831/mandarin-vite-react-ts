/**
 * @file apps/backend/src/modules/assistant/services/__tests__/turn-quota.test.ts
 * @description Unit tests for the assistant turn quota gate (Epic 43 / Story 43-03): the reason to
 *   `{code, message}` mapping, the consume request shape for guest and registered owners, a denied
 *   consume throwing `TurnQuotaRefusedError`, and the service consuming once per `turnId` with a refused
 *   turn starting nothing. The quota is the injected `GuestConversationQuotaFixture`; no wall clock.
 */
import { describe, it, expect } from "vitest";
import type { AIQuotaDecision, QuotaDecisionReason } from "@mandarin/shared-types";
import { AssistantTurnService } from "../AssistantTurnService.js";
import { AssistantModelAdapter } from "../assistant-model.adapter.js";
import { InMemoryTurnEventBuffer } from "../turn-event-buffer.js";
import { InMemoryConversationMemoryStore } from "../conversation-memory.store.js";
import { TurnQuotaRefusedError, consumeTurnQuota, turnQuotaErrorBody } from "../turn-quota.js";
import type { AssistantModelChunk, AssistantTurnInput } from "../../types/turns.js";
import type { ConversationOwner } from "../../types/conversation-memory.js";
import { GuestConversationQuotaFixture } from "../../__tests__/guest-conversation-quota.fixture.js";

const TURN_ID = "11111111-2222-4333-8444-555555555555";
const GUEST: ConversationOwner = { guestKey: "a1b2c3d4e5f60718" };
const USER: ConversationOwner = { userId: "user-1" };

const ALL_REASONS: QuotaDecisionReason[] = [
  "ok",
  "guest_quota_exhausted",
  "user_budget_exhausted",
  "tts_quota_exhausted",
  "conversation_quota_exhausted",
  "breaker_cache_only",
];

function deniedDecision(reason: QuotaDecisionReason): AIQuotaDecision {
  return {
    allowed: false,
    reason,
    feature: "conversation",
    limit: 5,
    remaining: 0,
    resetAt: "2026-12-22T00:00:00.000Z",
    retryAfterSeconds: 60,
  };
}

/** Model that counts how many turns it was asked to run. */
class CountingModel extends AssistantModelAdapter {
  calls = 0;
  async *streamTurn(_input: AssistantTurnInput): AsyncIterable<AssistantModelChunk> {
    this.calls += 1;
    yield { kind: "text", text: "hi" };
    yield { kind: "usage", usage: { inputTokens: 1, outputTokens: 1 } };
  }
}

/** Each call to the returned service's turn-id source yields a fresh id, so every turn is its own charge. */
function makeService(quota: GuestConversationQuotaFixture, model: AssistantModelAdapter) {
  let issued = 0;
  return new AssistantTurnService({
    buffer: new InMemoryTurnEventBuffer(),
    model,
    quota,
    memory: new InMemoryConversationMemoryStore(),
    pollIntervalMs: 1,
    startWindowMs: 100,
    sleep: async () => {},
    newTurnId: () => {
      issued += 1;
      return issued === 1 ? TURN_ID : `${TURN_ID}-${issued}`;
    },
  });
}

describe("turnQuotaErrorBody", () => {
  it.each(ALL_REASONS)(
    "maps reason %s to a code equal to the reason and a Failed-to message",
    (reason) => {
      const body = turnQuotaErrorBody(deniedDecision(reason));
      expect(body.code).toBe(reason);
      expect(body.message.startsWith("Failed to start assistant turn")).toBe(true);
    },
  );

  it("names the conversation cap in the message for conversation_quota_exhausted", () => {
    expect(turnQuotaErrorBody(deniedDecision("conversation_quota_exhausted"))).toEqual({
      code: "conversation_quota_exhausted",
      message: "Failed to start assistant turn: conversation quota exhausted",
    });
  });

  it("returns only the {code, message} pair", () => {
    expect(Object.keys(turnQuotaErrorBody(deniedDecision("guest_quota_exhausted"))).sort()).toEqual(
      ["code", "message"],
    );
  });
});

describe("consumeTurnQuota", () => {
  it("sends the conversation feature, the guest scope, the sessionId and the turnId as the idempotency key", async () => {
    const quota = new GuestConversationQuotaFixture();
    await consumeTurnQuota(quota, { owner: GUEST, sessionId: "s-1", turnId: TURN_ID });

    expect(quota.requests).toEqual([
      {
        feature: "conversation",
        guestKey: GUEST.guestKey,
        sessionId: "s-1",
        idempotencyKey: TURN_ID,
        units: 1,
      },
    ]);
  });

  it("scopes a registered turn by userId and never sends a guestKey", async () => {
    const quota = new GuestConversationQuotaFixture();
    await consumeTurnQuota(quota, { owner: USER, sessionId: "s-1", turnId: TURN_ID });

    expect(quota.requests[0]).toEqual({
      feature: "conversation",
      userId: "user-1",
      sessionId: "s-1",
      idempotencyKey: TURN_ID,
      units: 1,
    });
    expect(quota.requests[0]).not.toHaveProperty("guestKey");
  });

  it("resolves with the decision when allowed", async () => {
    const decision = await consumeTurnQuota(new GuestConversationQuotaFixture(), {
      owner: GUEST,
      sessionId: "s-1",
      turnId: TURN_ID,
    });
    expect(decision).toMatchObject({ allowed: true, reason: "ok", feature: "conversation" });
  });

  it("throws TurnQuotaRefusedError carrying the denied decision", async () => {
    const quota = new GuestConversationQuotaFixture();
    quota.userBudgetExhausted = true;

    const error = await consumeTurnQuota(quota, {
      owner: USER,
      sessionId: "s-1",
      turnId: TURN_ID,
    }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(TurnQuotaRefusedError);
    expect((error as TurnQuotaRefusedError).decision.reason).toBe("user_budget_exhausted");
  });
});

describe("AssistantTurnService quota gate", () => {
  it("consumes exactly once for a turn, before the model runs", async () => {
    const quota = new GuestConversationQuotaFixture();
    const model = new CountingModel();
    const service = makeService(quota, model);

    await service.startTurn({ sessionId: "s-1", message: "hello" }, GUEST);

    expect(quota.requests).toHaveLength(1);
    expect(quota.requests[0]?.idempotencyKey).toBe(TURN_ID);
  });

  it("refuses a denied turn: rejects, starts no model call and writes no events", async () => {
    const quota = new GuestConversationQuotaFixture();
    quota.userBudgetExhausted = true;
    const model = new CountingModel();
    const buffer = new InMemoryTurnEventBuffer();
    const service = new AssistantTurnService({
      buffer,
      model,
      quota,
      memory: new InMemoryConversationMemoryStore(),
      newTurnId: () => TURN_ID,
    });

    await expect(
      service.startTurn({ sessionId: "s-1", message: "hi" }, USER),
    ).rejects.toBeInstanceOf(TurnQuotaRefusedError);
    expect(model.calls).toBe(0);
    expect(await buffer.readAll(TURN_ID)).toEqual([]);
  });

  it("does not re-consume when the event stream is replayed", async () => {
    const quota = new GuestConversationQuotaFixture();
    const service = makeService(quota, new CountingModel());
    await service.startTurn({ sessionId: "s-1", message: "hello" }, GUEST);

    for await (const _item of service.replay(TURN_ID, 0)) {
      // drain the stream, as a reconnect does
    }
    for await (const _item of service.replay(TURN_ID, 0)) {
      // a second reconnect
    }

    expect(quota.requests).toHaveLength(1);
  });

  it("refuses a guest's second distinct session with conversation_quota_exhausted", async () => {
    const quota = new GuestConversationQuotaFixture();
    const service = makeService(quota, new CountingModel());
    await service.startTurn({ sessionId: "s-1", message: "hello" }, GUEST);

    const refusal = await service
      .startTurn({ sessionId: "s-2", message: "hello" }, GUEST)
      .catch((e: unknown) => e);

    expect(refusal).toBeInstanceOf(TurnQuotaRefusedError);
    expect((refusal as TurnQuotaRefusedError).decision.reason).toBe("conversation_quota_exhausted");
  });

  it("allows five turns in one session and refuses the sixth", async () => {
    const quota = new GuestConversationQuotaFixture();
    const turnIds = ["t-1", "t-2", "t-3", "t-4", "t-5", "t-6"];
    let next = 0;
    const service = new AssistantTurnService({
      buffer: new InMemoryTurnEventBuffer(),
      model: new CountingModel(),
      quota,
      memory: new InMemoryConversationMemoryStore(),
      pollIntervalMs: 1,
      startWindowMs: 100,
      sleep: async () => {},
      newTurnId: () => turnIds[next++] ?? "t-unused",
    });

    for (let turn = 0; turn < 5; turn += 1) {
      await service.startTurn({ sessionId: "s-1", message: "m" }, GUEST);
    }
    const sixth = await service
      .startTurn({ sessionId: "s-1", message: "m" }, GUEST)
      .catch((e: unknown) => e);

    expect(quota.requests).toHaveLength(6);
    expect((sixth as TurnQuotaRefusedError).decision.reason).toBe("conversation_quota_exhausted");
  });
});
