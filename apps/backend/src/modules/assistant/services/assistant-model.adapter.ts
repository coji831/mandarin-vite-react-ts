/**
 * @file apps/backend/src/modules/assistant/services/assistant-model.adapter.ts
 * @description Model seam for the assistant turn stream (Epic 43 / Story 43-01). The transport depends
 *   on the abstract `AssistantModelAdapter` only. `FakeAssistantModelAdapter` is the skeleton
 *   implementation: it streams a fixed reply token by token and makes no model call. Tests inject their
 *   own adapter. The real model adapter arrives with the model story, not here.
 */

import type { AssistantModelChunk, AssistantTurnInput } from "../types/turns.js";

/** Abstract DI token and contract for the model that produces one turn's reply. */
export abstract class AssistantModelAdapter {
  /** Yield text deltas in order, then exactly one usage chunk as the final item. */
  abstract streamTurn(input: AssistantTurnInput): AsyncIterable<AssistantModelChunk>;
}

/** The deterministic skeleton reply, split into the tokens the fake adapter streams. */
export const FAKE_REPLY_TOKENS: readonly string[] = ["This ", "is ", "a ", "skeleton ", "reply."];

/** A tool call the fake adapter requests once per turn, before its reply (tests only). */
export interface FakeToolRequest {
  name: string;
  arguments: unknown;
}

/**
 * Deterministic fake adapter for the transport skeleton. No model call is made. With `toolRequest`, the first
 * round of a turn requests that tool call and the later rounds (which carry its result) reply as usual, so
 * the tool loop can be exercised without a model.
 */
export class FakeAssistantModelAdapter extends AssistantModelAdapter {
  private readonly toolRequest: FakeToolRequest | undefined;

  constructor(options: { toolRequest?: FakeToolRequest } = {}) {
    super();
    this.toolRequest = options.toolRequest;
  }

  async *streamTurn(input: AssistantTurnInput): AsyncIterable<AssistantModelChunk> {
    if (this.toolRequest !== undefined && input.toolResults.length === 0) {
      yield {
        kind: "tool_call",
        call: {
          callId: `${input.turnId}-fake-call`,
          name: this.toolRequest.name,
          arguments: this.toolRequest.arguments,
        },
      };
      yield { kind: "usage", usage: { inputTokens: 0, outputTokens: 0 } };
      return;
    }
    for (const text of FAKE_REPLY_TOKENS) {
      yield { kind: "text", text };
    }
    const inputTokens = input.message
      .trim()
      .split(/\s+/)
      .filter((word) => word !== "").length;
    yield {
      kind: "usage",
      usage: { inputTokens, outputTokens: FAKE_REPLY_TOKENS.length },
    };
  }
}
