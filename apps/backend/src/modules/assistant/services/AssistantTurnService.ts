/**
 * @file apps/backend/src/modules/assistant/services/AssistantTurnService.ts
 * @description Turn transport for the assistant conversation (Epic 43 / Story 43-01, D1-D3). `startTurn`
 *   assigns a turn id and runs the model in the background, appending `token`, then `done` or `error`
 *   to the replay buffer. `replay` yields a turn's events after a sequence cursor (the `Last-Event-ID`)
 *   by polling the buffer until a terminal event. Clock, sleep and turn id are injected for tests.
 */

import { randomUUID } from "node:crypto";
import type { IAIQuota } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import type { AssistantModelAdapter } from "./assistant-model.adapter.js";
import { AssistantActivityEmitter } from "./assistant-activity.js";
import type { AssistantActivityRecorder } from "../types/activity.js";
import type { TurnEventBuffer } from "./turn-event-buffer.js";
import { consumeTurnQuota } from "./turn-quota.js";
import {
  ConversationMemoryStore,
  InMemoryConversationMemoryStore,
} from "./conversation-memory.store.js";
import {
  conversationMemoryKey,
  conversationMemoryTtlSeconds,
  type ConversationMessage,
  type ConversationOwner,
} from "../types/conversation-memory.js";
import {
  emptyLearnerContextSnapshot,
  type LearnerContextSnapshot,
  type LearnerContextSource,
} from "../types/learner-context.js";
import type {
  AssistantTurnInput,
  StartTurnRequest,
  StartTurnResponse,
  TurnEventPayload,
  TurnStreamItem,
  TurnUsage,
} from "../types/turns.js";
import type {
  AssistantToolCall,
  AssistantToolContext,
  AssistantToolResult,
} from "../types/tools.js";
import {
  AssistantToolRunner,
  assistantToolDefinitions,
  refuseAssistantToolCall,
} from "./assistant-tools.js";

const logger = createLogger("AssistantTurnService");

/** Model rounds per turn. A round that requested a tool is followed by another; the cap bounds the loop. */
export const MAX_TOOL_ROUNDS = 3;

/** Error codes carried in `error` events. */
export const TURN_ERROR_CODES = {
  modelFailure: "MODEL_FAILURE",
  streamFailure: "STREAM_FAILED",
  turnNotFound: "TURN_NOT_FOUND",
} as const;

/** How long a stream waits for a first event before it reports the turn unknown. */
const DEFAULT_START_WINDOW_MS = 30_000;
const DEFAULT_POLL_INTERVAL_MS = 50;

export interface AssistantTurnServiceOptions {
  buffer: TurnEventBuffer;
  model: AssistantModelAdapter;
  /** Epic 34's `IAIQuota`; every turn is consumed here before its model call (43-03). */
  quota: IAIQuota;
  memory?: ConversationMemoryStore;
  /** Learner-context snapshot source (43-04). Absent: every turn gets the empty snapshot. */
  learnerContext?: LearnerContextSource;
  /** Closed read-only tool registry (43-05). Absent: the model's tool calls are refused. */
  tools?: AssistantToolRunner;
  /** P6 activity writer (43-06). Absent or guest owner: no activity events. Failures never fail a turn. */
  activity?: AssistantActivityRecorder;
  pollIntervalMs?: number;
  startWindowMs?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  newTurnId?: () => string;
}

function isTerminal(payload: TurnEventPayload): boolean {
  return payload.event === "done" || payload.event === "error";
}

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export class AssistantTurnService {
  private readonly buffer: TurnEventBuffer;
  private readonly model: AssistantModelAdapter;
  private readonly quota: IAIQuota;
  private readonly memory: ConversationMemoryStore;
  private readonly learnerContext: LearnerContextSource | undefined;
  private readonly tools: AssistantToolRunner | undefined;
  private readonly activity: AssistantActivityEmitter;
  private readonly pollIntervalMs: number;
  private readonly startWindowMs: number;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly newTurnId: () => string;

  constructor(options: AssistantTurnServiceOptions) {
    this.buffer = options.buffer;
    this.model = options.model;
    this.quota = options.quota;
    this.memory = options.memory ?? new InMemoryConversationMemoryStore({ now: options.now });
    this.learnerContext = options.learnerContext;
    this.tools = options.tools;
    this.activity = new AssistantActivityEmitter(options.activity);
    this.pollIntervalMs = options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
    this.startWindowMs = options.startWindowMs ?? DEFAULT_START_WINDOW_MS;
    this.now = options.now ?? (() => Date.now());
    this.sleep = options.sleep ?? defaultSleep;
    this.newTurnId = options.newTurnId ?? (() => randomUUID());
  }

  /**
   * Assign a turn id, consume the turn from the quota, and start the model in the background. Resolves
   * before any token exists. The memory key is built here, so an owner or session without an identifier
   * fails before a turn id is issued. A quota denial rejects with `TurnQuotaRefusedError` and starts no
   * turn, so the POST refusal is the only response a denied turn gets.
   */
  async startTurn(request: StartTurnRequest, owner: ConversationOwner): Promise<StartTurnResponse> {
    const memoryKey = conversationMemoryKey(owner, request.sessionId);
    const turnId = this.newTurnId();
    await consumeTurnQuota(this.quota, { owner, sessionId: request.sessionId, turnId });
    void this.runTurn({
      turnId,
      sessionId: request.sessionId,
      message: request.message,
      memoryKey,
      owner,
    });
    return { turnId };
  }

  /**
   * Yield the turn's events with `seq > afterSeq`, then end at the terminal event. A reconnect after
   * the terminal event ends at once. A turn with no events inside the start window is reported as
   * `TURN_NOT_FOUND` (synthetic item, `seq: null`), and so does a reconnect past cursor zero whose events
   * have expired from the buffer. A read failure is reported as `STREAM_FAILED`. Every path ends at a
   * terminal event; the generator never returns while the turn is still unfinished.
   */
  async *replay(turnId: string, afterSeq: number): AsyncGenerator<TurnStreamItem> {
    let cursor = afterSeq;
    const deadline = this.now() + this.startWindowMs;
    for (;;) {
      let all;
      try {
        all = await this.buffer.readAll(turnId);
      } catch (error) {
        logger.error(`Failed to read assistant turn events for ${turnId}`, error);
        yield {
          seq: null,
          payload: {
            event: "error",
            data: {
              code: TURN_ERROR_CODES.streamFailure,
              message: "Failed to read turn events",
            },
          },
        };
        return;
      }

      for (const stored of all) {
        if (stored.seq <= cursor) continue;
        yield { seq: stored.seq, payload: stored.payload };
        cursor = stored.seq;
        if (isTerminal(stored.payload)) return;
      }

      const last = all[all.length - 1];
      if (last !== undefined && isTerminal(last.payload)) return;

      if (all.length === 0) {
        // A cursor past zero means events were already delivered, so an empty buffer means they expired
        // (the 300 s replay TTL). The stream still ends with a terminal error, never silently.
        if (cursor > 0 || this.now() >= deadline) {
          yield {
            seq: null,
            payload: {
              event: "error",
              data: {
                code: TURN_ERROR_CODES.turnNotFound,
                message: "Failed to stream turn events: turn not found",
              },
            },
          };
          return;
        }
      }

      await this.sleep(this.pollIntervalMs);
    }
  }

  /**
   * Run the model for one turn. Never rejects: failures are appended as an `error` event. The session
   * memory is read before the model runs (fail-open: an unreadable memory answers with no history) and
   * the completed exchange is written before `done` is appended, so a follow-up sent on `done` sees it.
   * A turn that fails writes nothing to memory.
   */
  private async runTurn(
    input: Omit<AssistantTurnInput, "history" | "learnerContext" | "tools" | "toolResults"> & {
      memoryKey: string;
      owner: ConversationOwner;
    },
  ): Promise<void> {
    const { memoryKey, owner, ...turn } = input;
    const usage: TurnUsage = { inputTokens: 0, outputTokens: 0 };
    const toolResults: AssistantToolResult[] = [];
    let reply = "";
    try {
      const history = await this.readHistory(memoryKey);
      const learnerContext = await this.readLearnerContext(owner);
      if (history.length === 0) {
        this.activity.conversationStarted(owner, turn.sessionId);
      }
      const turnIndex = history.filter((message) => message.role === "user").length;
      const tools = this.tools === undefined ? [] : assistantToolDefinitions();
      for (let round = 1; ; round += 1) {
        let requested = false;
        for await (const chunk of this.model.streamTurn({
          ...turn,
          history,
          learnerContext,
          tools,
          toolResults: [...toolResults],
        })) {
          if (chunk.kind === "text") {
            reply += chunk.text;
            await this.buffer.append(turn.turnId, {
              event: "token",
              data: { turnId: turn.turnId, text: chunk.text },
            });
          } else if (chunk.kind === "tool_call") {
            requested = true;
            toolResults.push(await this.runToolCall(chunk.call, learnerContext.scope));
          } else {
            usage.inputTokens += chunk.usage.inputTokens;
            usage.outputTokens += chunk.usage.outputTokens;
          }
        }
        if (!requested || round >= MAX_TOOL_ROUNDS) break;
      }
      await this.writeExchange(memoryKey, turn.message, reply);
      this.activity.turnCompleted(owner, turn.sessionId, turnIndex, toolResults);
      await this.buffer.append(turn.turnId, {
        event: "done",
        data: { turnId: turn.turnId, usage },
      });
    } catch (error) {
      logger.warn(`Failed to generate assistant turn ${turn.turnId}`, error);
      await this.appendModelFailure(turn.turnId);
    }
  }

  /**
   * Run one model-requested call. With no registry configured every call is refused as an unknown tool, so a
   * turn without tools cannot reach any data path. The scope comes from the server-side snapshot only.
   */
  private async runToolCall(
    call: AssistantToolCall,
    scope: AssistantToolContext["scope"],
  ): Promise<AssistantToolResult> {
    if (this.tools === undefined) {
      logger.warn(`Refused assistant tool call ${call.name}: no tool registry configured`);
      return refuseAssistantToolCall(call, "unknown_tool");
    }
    return this.tools.run(call, { scope });
  }

  private async readHistory(memoryKey: string): Promise<readonly ConversationMessage[]> {
    try {
      return await this.memory.readRecent(memoryKey);
    } catch (error) {
      logger.warn(
        `Failed to read assistant conversation memory ${memoryKey}, continuing without it`,
        error,
      );
      return [];
    }
  }

  /**
   * Fail-open like the history read: an unreadable snapshot answers with the empty snapshot, which asserts no
   * progress, and the failure is logged.
   */
  private async readLearnerContext(owner: ConversationOwner): Promise<LearnerContextSnapshot> {
    if (this.learnerContext === undefined) return emptyLearnerContextSnapshot();
    try {
      return await this.learnerContext.build(owner);
    } catch (error) {
      logger.warn("Failed to build learner context, continuing with the empty snapshot", error);
      return emptyLearnerContextSnapshot();
    }
  }

  private async writeExchange(memoryKey: string, message: string, reply: string): Promise<void> {
    const messages: ConversationMessage[] = [{ role: "user", content: message }];
    if (reply !== "") {
      messages.push({ role: "assistant", content: reply });
    }
    try {
      await this.memory.append(memoryKey, messages, conversationMemoryTtlSeconds(this.now()));
    } catch (error) {
      logger.error(`Failed to write assistant conversation memory ${memoryKey}`, error);
    }
  }

  private async appendModelFailure(turnId: string): Promise<void> {
    try {
      await this.buffer.append(turnId, {
        event: "error",
        data: {
          code: TURN_ERROR_CODES.modelFailure,
          message: "Failed to generate assistant turn",
        },
      });
    } catch (error) {
      logger.error(`Failed to record assistant turn failure ${turnId}`, error);
    }
  }
}
