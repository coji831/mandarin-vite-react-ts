/**
 * @file apps/backend/src/modules/assistant/services/assistant-tools.ts
 * @description Closed, read-only tool registry for the assistant turn (Epic 43 / Story 43-05, AC3). The
 *   registry is a frozen map from tool name to a validated input schema and a `Retriever` read. A name
 *   outside the map is refused and never executed. The runner holds one dependency, the `Retriever`, so no
 *   other data path is reachable from a tool. Arguments are validated at this boundary, strictly: an extra
 *   key is a refusal, so the model cannot pass a learner id, a path or a query through a tool.
 */

import { z } from "zod";
import { createLogger } from "../../../shared/utils/logger.js";
import type { Retriever, RetrievalResult } from "../../retrieval/index.js";
import { TURN_MESSAGE_MAX_LENGTH } from "../types/turns.js";
import type {
  AssistantToolCall,
  AssistantToolContext,
  AssistantToolDefinition,
  AssistantToolHit,
  AssistantToolResult,
} from "../types/tools.js";

const logger = createLogger("AssistantTools");

/** Largest `limit` a tool call may request. Ranking limits content; it never widens scope. */
export const SEARCH_CONTENT_MAX_LIMIT = 10;
/** Default `limit` when the model omits it. */
export const SEARCH_CONTENT_DEFAULT_LIMIT = 5;

const searchContentArgs = z
  .object({
    text: z.string().trim().min(1).max(TURN_MESSAGE_MAX_LENGTH),
    kind: z.enum(["word", "grammar", "any"]),
    limit: z.number().int().min(1).max(SEARCH_CONTENT_MAX_LIMIT).optional(),
  })
  .strict();

type SearchContentArgs = z.infer<typeof searchContentArgs>;

interface RegisteredTool {
  readonly definition: AssistantToolDefinition;
  readonly schema: z.ZodType<SearchContentArgs>;
}

/** The closed registry. Adding a tool is a change here and in the test that lists the registry. */
const TOOL_REGISTRY: Readonly<Record<string, RegisteredTool>> = Object.freeze({
  search_content: {
    definition: {
      name: "search_content",
      description:
        "Search the Mandarin content library (words and grammar patterns) for a term. Read-only. Returns content identifiers and match tiers only.",
      parameters: {
        type: "object",
        properties: {
          text: { type: "string", minLength: 1, maxLength: TURN_MESSAGE_MAX_LENGTH },
          kind: { type: "string", enum: ["word", "grammar", "any"] },
          limit: { type: "integer", minimum: 1, maximum: SEARCH_CONTENT_MAX_LIMIT },
        },
        required: ["text", "kind"],
        additionalProperties: false,
      },
    },
    schema: searchContentArgs,
  },
});

/** Names of every registered tool, in registry order. */
export const ASSISTANT_TOOL_NAMES: readonly string[] = Object.freeze(Object.keys(TOOL_REGISTRY));

/** True only for a name present in the closed registry (own keys; prototype names do not count). */
export function isRegisteredAssistantTool(name: string): boolean {
  return Object.prototype.hasOwnProperty.call(TOOL_REGISTRY, name);
}

/** The tool declarations the model is shown, in registry order. */
export function assistantToolDefinitions(): readonly AssistantToolDefinition[] {
  return ASSISTANT_TOOL_NAMES.map((name) => TOOL_REGISTRY[name]!.definition);
}

/** Refusal for a call the turn service will not execute (unknown tool, or no registry configured). */
export function refuseAssistantToolCall(
  call: AssistantToolCall,
  reason: "unknown_tool" | "invalid_arguments",
): AssistantToolResult {
  const message =
    reason === "unknown_tool"
      ? `Failed to run assistant tool ${call.name}: unknown tool`
      : `Failed to run assistant tool ${call.name}: invalid arguments`;
  return { callId: call.callId, name: call.name, status: "refused", reason, message };
}

/** Runs model-requested tool calls against the closed registry. Its only dependency is the `Retriever`. */
export class AssistantToolRunner {
  private readonly retriever: Retriever;

  constructor(retriever: Retriever) {
    this.retriever = retriever;
  }

  /** Validate and run one call. Never throws: every outcome is a result the model can read. */
  async run(call: AssistantToolCall, context: AssistantToolContext): Promise<AssistantToolResult> {
    if (!isRegisteredAssistantTool(call.name)) {
      logger.warn(`Refused assistant tool call to unregistered tool ${call.name}`);
      return refuseAssistantToolCall(call, "unknown_tool");
    }
    const tool = TOOL_REGISTRY[call.name]!;
    const parsed = tool.schema.safeParse(call.arguments);
    if (!parsed.success) {
      logger.warn(`Refused assistant tool call ${call.name} with invalid arguments`);
      return refuseAssistantToolCall(call, "invalid_arguments");
    }
    return this.searchContent(call, parsed.data, context);
  }

  private async searchContent(
    call: AssistantToolCall,
    args: SearchContentArgs,
    context: AssistantToolContext,
  ): Promise<AssistantToolResult> {
    let result: RetrievalResult;
    try {
      result = await this.retriever.retrieve({
        text: args.text,
        kind: args.kind,
        scope: context.scope,
        limit: args.limit ?? SEARCH_CONTENT_DEFAULT_LIMIT,
      });
    } catch (error) {
      logger.warn(`Failed to retrieve content for assistant tool ${call.name}`, error);
      return {
        callId: call.callId,
        name: call.name,
        status: "unavailable",
        message: "Failed to retrieve content: answer without retrieved context",
      };
    }
    if (result.confidence === "high" && result.hits.length > 0) {
      return {
        callId: call.callId,
        name: call.name,
        status: "hits",
        hits: result.hits.map(toToolHit),
      };
    }
    return {
      callId: call.callId,
      name: call.name,
      status: "low_confidence",
      candidates: result.candidates.map(toToolHit),
    };
  }
}

function toToolHit(hit: RetrievalResult["hits"][number]): AssistantToolHit {
  return { contentId: hit.contentId, kind: hit.kind, score: hit.score, matchedBy: hit.matchedBy };
}
