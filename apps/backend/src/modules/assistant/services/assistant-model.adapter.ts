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

/** Deterministic fake adapter for the transport skeleton. No model call is made. */
export class FakeAssistantModelAdapter extends AssistantModelAdapter {
  async *streamTurn(input: AssistantTurnInput): AsyncIterable<AssistantModelChunk> {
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
