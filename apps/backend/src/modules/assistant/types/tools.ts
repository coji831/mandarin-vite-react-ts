/**
 * @file apps/backend/src/modules/assistant/types/tools.ts
 * @description Read-only tool seam for the assistant turn (Epic 43 / Story 43-05, AC3). The model may only
 *   request a tool from the closed registry in `services/assistant-tools.ts`; every tool resolves to a
 *   `Retriever` read under the learner's `PhaseScope`. No type here names a write operation.
 */

import type { PhaseScope, RetrievalHit } from "../../retrieval/index.js";

/** A tool call the model requested. `arguments` is untrusted until the registry validates it. */
export interface AssistantToolCall {
  /** Model-assigned id, echoed back in the matching result. */
  callId: string;
  /** Requested tool name. Unknown names are refused, never executed. */
  name: string;
  /** Requested arguments, exactly as the model produced them. */
  arguments: unknown;
}

/** Outcome of a tool call, handed back to the model on the next round. */
export type AssistantToolResult =
  | {
      callId: string;
      name: string;
      status: "hits";
      hits: readonly AssistantToolHit[];
    }
  | {
      callId: string;
      name: string;
      status: "low_confidence";
      candidates: readonly AssistantToolHit[];
    }
  | {
      callId: string;
      name: string;
      status: "unavailable";
      message: string;
    }
  | {
      callId: string;
      name: string;
      status: "refused";
      reason: "unknown_tool" | "invalid_arguments";
      message: string;
    };

/** One retrieved content identifier, without any learner data. */
export interface AssistantToolHit {
  contentId: string;
  kind: string;
  score: number;
  matchedBy: RetrievalHit["matchedBy"];
}

/** A tool as declared to the model. `parameters` is a JSON Schema object describing the arguments. */
export interface AssistantToolDefinition {
  name: string;
  description: string;
  parameters: Readonly<Record<string, unknown>>;
}

/** Execution context a tool run receives from the turn service. The scope is server-supplied, never model-supplied. */
export interface AssistantToolContext {
  scope: PhaseScope;
}
