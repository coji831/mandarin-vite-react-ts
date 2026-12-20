/**
 * @file apps/backend/src/modules/assistant/types/turns.ts
 * @description Internal seam types for the assistant conversation transport (Epic 43 / Story 43-01,
 *   decisions D1-D4). The SSE contract is named events `token {turnId, text}`, `done {turnId, usage}`
 *   and `error {code, message}`; one stream per turn. The replay buffer key and TTL are fixed here.
 */

import type { QuotaDecisionReason } from "@mandarin/shared-types";
import type { ConversationMessage } from "./conversation-memory.js";
import type { LearnerContextSnapshot } from "./learner-context.js";
import type { AssistantToolCall, AssistantToolDefinition, AssistantToolResult } from "./tools.js";

/** Replay buffer lifetime for one turn's events, in seconds (D3). */
export const TURN_EVENTS_TTL_SECONDS = 300;

/** Maximum `sessionId` length accepted at the boundary. */
export const TURN_SESSION_ID_MAX_LENGTH = 128;

/** Maximum `message` length accepted at the boundary, in characters after trimming. */
export const TURN_MESSAGE_MAX_LENGTH = 2000;

/** Redis list key holding the ordered events of one turn (D3). */
export function turnEventsKey(turnId: string): string {
  return `assistant:turn:${turnId}:events`;
}

/** Token usage reported on `done`. */
export interface TurnUsage {
  inputTokens: number;
  outputTokens: number;
}

/** Data of the `token` event. */
export interface TurnTokenData {
  turnId: string;
  text: string;
}

/** Data of the `done` event. */
export interface TurnDoneData {
  turnId: string;
  usage: TurnUsage;
}

/** Data of the `error` event. The stream error envelope is `{code, message}`, not `{success, data}` (D4). */
export interface TurnErrorData {
  code: string;
  message: string;
}

/** One event on a turn stream. `done` and `error` are terminal. */
export type TurnEventPayload =
  | { event: "token"; data: TurnTokenData }
  | { event: "done"; data: TurnDoneData }
  | { event: "error"; data: TurnErrorData };

/** An event read back from the replay buffer. `seq` is the 1-based SSE `id`. */
export interface StoredTurnEvent {
  seq: number;
  payload: TurnEventPayload;
}

/**
 * One item of a turn stream. `seq` is null for a synthetic event that is not stored in the buffer
 * (for example an unknown turn), so it carries no SSE `id`.
 */
export interface TurnStreamItem {
  seq: number | null;
  payload: TurnEventPayload;
}

/** Body of `POST /v1/assistant/turns`, validated at the controller boundary. */
export interface StartTurnRequest {
  sessionId: string;
  message: string;
}

/** Response of `POST /v1/assistant/turns` (HTTP 202). */
export interface StartTurnResponse {
  turnId: string;
}

/**
 * One chunk produced by a model adapter: a text delta, a tool call the model requests (43-05), or the usage
 * report. A usage chunk ends one model round; a round that requested a tool is followed by another round.
 */
export type AssistantModelChunk =
  | { kind: "text"; text: string }
  | { kind: "tool_call"; call: AssistantToolCall }
  | { kind: "usage"; usage: TurnUsage };

/**
 * Input handed to a model adapter for one round of one turn. `history` is the session memory, oldest first
 * (43-02). `learnerContext` is the in-process learner snapshot for the owner (43-04). `tools` is the closed,
 * read-only registry the model may call (43-05). `toolResults` holds every result already produced this turn,
 * oldest first, so the adapter can answer with them on the next round.
 */
export interface AssistantTurnInput {
  turnId: string;
  sessionId: string;
  message: string;
  history: readonly ConversationMessage[];
  learnerContext: LearnerContextSnapshot;
  tools: readonly AssistantToolDefinition[];
  toolResults: readonly AssistantToolResult[];
}

/**
 * The `{code, message}` body for a refused turn. `code` is the decision reason, so a guest sixth turn
 * is `conversation_quota_exhausted`. The message follows "Failed to {action} {resource}".
 */
export interface TurnQuotaErrorBody {
  code: QuotaDecisionReason;
  message: string;
}
