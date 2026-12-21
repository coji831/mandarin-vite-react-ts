/**
 * @file apps/backend/src/modules/assistant/nest/__tests__/turn-quota.integration.test.ts
 * @description Integration tests for the assistant turn quota gate (Epic 43 / Story 43-03, AC2). The
 *   real `AssistantTurnsController` and `AssistantTurnService` run over the injected
 *   `GuestConversationQuotaFixture` (Epic 34's guest conversation rule on the consume fields). Covers:
 *   a guest's second session and sixth turn refused on POST with `conversation_quota_exhausted`; a
 *   registered user refused at the per-user budget; the consume carrying the sessionId and turnId; and a
 *   reconnect on the events route not consuming again.
 */
import { describe, it, expect } from "vitest";
import { HttpException, HttpStatus } from "@nestjs/common";
import type { Request } from "express";
import { lastValueFrom, toArray } from "rxjs";
import {
  AssistantTurnsController,
  toTurnQuotaHttpException,
} from "../assistant-turns.controller.js";
import { AssistantTurnService } from "../../services/AssistantTurnService.js";
import { FakeAssistantModelAdapter } from "../../services/assistant-model.adapter.js";
import { InMemoryTurnEventBuffer } from "../../services/turn-event-buffer.js";
import { InMemoryConversationMemoryStore } from "../../services/conversation-memory.store.js";
import { TurnQuotaRefusedError } from "../../services/turn-quota.js";
import { GuestConversationQuotaFixture } from "../../__tests__/guest-conversation-quota.fixture.js";

const GUEST_REQUEST = {
  headers: { "x-device-id": "device-quota-1" },
  ip: "203.0.113.20",
} as unknown as Request;
const OTHER_GUEST_REQUEST = {
  headers: { "x-device-id": "device-quota-2" },
  ip: "203.0.113.21",
} as unknown as Request;
const USER_REQUEST = {
  userId: "user-quota-1",
  headers: {},
  ip: "203.0.113.22",
} as unknown as Request;

function makeStack() {
  const quota = new GuestConversationQuotaFixture();
  const service = new AssistantTurnService({
    buffer: new InMemoryTurnEventBuffer(),
    model: new FakeAssistantModelAdapter(),
    quota,
    memory: new InMemoryConversationMemoryStore(),
    pollIntervalMs: 1,
    startWindowMs: 10_000,
    sleep: async () => {},
  });
  const controller = new AssistantTurnsController(service);
  return { quota, service, controller };
}

/** Resolves to the HttpException a POST rejected with, failing the test if it resolved. */
async function postRefusal(
  controller: AssistantTurnsController,
  sessionId: string,
  req: Request,
): Promise<HttpException> {
  try {
    await controller.startTurn({ sessionId, message: "hello" }, req);
  } catch (error) {
    if (error instanceof HttpException) return error;
    throw error;
  }
  throw new Error("Failed to refuse assistant turn: the POST was accepted");
}

describe("assistant turn quota gate (integration)", () => {
  it("accepts a guest's first session turn and consumes it with the sessionId and turnId", async () => {
    const { quota, controller } = makeStack();

    const result = await controller.startTurn(
      { sessionId: "s-1", message: "hello" },
      GUEST_REQUEST,
    );

    expect(result.turnId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(quota.requests).toEqual([
      {
        feature: "conversation",
        guestKey: expect.stringMatching(/^[0-9a-f]{16}$/),
        sessionId: "s-1",
        idempotencyKey: result.turnId,
        units: 1,
      },
    ]);
  });

  it("refuses a guest's second distinct session with 429 and the conversation_quota_exhausted body", async () => {
    const { controller } = makeStack();
    await controller.startTurn({ sessionId: "s-1", message: "hello" }, GUEST_REQUEST);

    const refusal = await postRefusal(controller, "s-2", GUEST_REQUEST);

    expect(refusal.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(refusal.getResponse()).toEqual({
      code: "conversation_quota_exhausted",
      message: "Failed to start assistant turn: conversation quota exhausted",
    });
  });

  it("refuses a sixth turn in one day with 429 and the conversation_quota_exhausted body", async () => {
    const { controller } = makeStack();
    for (let turn = 0; turn < 5; turn += 1) {
      await controller.startTurn({ sessionId: "s-1", message: "hello" }, GUEST_REQUEST);
    }

    const refusal = await postRefusal(controller, "s-1", GUEST_REQUEST);

    expect(refusal.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(refusal.getResponse()).toMatchObject({ code: "conversation_quota_exhausted" });
  });

  it("keeps one guest's quota separate from another guest's", async () => {
    const { controller } = makeStack();
    await controller.startTurn({ sessionId: "s-1", message: "hello" }, GUEST_REQUEST);

    const result = await controller.startTurn(
      { sessionId: "s-9", message: "hello" },
      OTHER_GUEST_REQUEST,
    );

    expect(result.turnId).toBeTypeOf("string");
  });

  it("refuses a registered user past the per-user daily budget with user_budget_exhausted", async () => {
    const { quota, controller } = makeStack();
    quota.userBudgetExhausted = true;

    const refusal = await postRefusal(controller, "s-1", USER_REQUEST);

    expect(refusal.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(refusal.getResponse()).toMatchObject({ code: "user_budget_exhausted" });
    expect(quota.requests[0]).toMatchObject({ userId: "user-quota-1" });
    expect(quota.requests[0]).not.toHaveProperty("guestKey");
  });

  it("consumes once per turnId: a reconnect on the events route does not consume again", async () => {
    const { quota, controller } = makeStack();
    const { turnId } = await controller.startTurn(
      { sessionId: "s-1", message: "hello" },
      GUEST_REQUEST,
    );

    const first = await lastValueFrom(
      controller.streamTurnEvents(turnId, undefined).pipe(toArray()),
    );
    const reconnect = await lastValueFrom(controller.streamTurnEvents(turnId, "0").pipe(toArray()));

    expect(first.map((event) => event.type)).toContain("done");
    expect(reconnect.map((event) => event.type)).toContain("done");
    expect(quota.requests).toHaveLength(1);
  });

  it("maps a refusal to a 429 HttpException with exactly the {code, message} body", () => {
    const refusal = new TurnQuotaRefusedError({
      allowed: false,
      reason: "guest_quota_exhausted",
      feature: "conversation",
      limit: 5,
      remaining: 0,
      resetAt: "2026-12-22T00:00:00.000Z",
    });

    const mapped = toTurnQuotaHttpException(refusal);

    expect(mapped.getStatus()).toBe(429);
    expect(mapped.getResponse()).toEqual({
      code: "guest_quota_exhausted",
      message: "Failed to start assistant turn: guest quota exhausted",
    });
  });
});
