/**
 * @file apps/backend/src/modules/assistant/services/AssistantTurnService.ts
 * @description Turn transport for the assistant conversation (Epic 43 / Story 43-01, D1-D3). `startTurn`
 *   assigns a turn id and runs the model in the background, appending `token`, then `done` or `error`
 *   to the replay buffer. `replay` yields a turn's events after a sequence cursor (the `Last-Event-ID`)
 *   by polling the buffer until a terminal event. Clock, sleep and turn id are injected for tests.
 */

import { randomUUID } from "node:crypto";
import { createLogger } from "../../../shared/utils/logger.js";
import type { AssistantModelAdapter } from "./assistant-model.adapter.js";
import type { TurnEventBuffer } from "./turn-event-buffer.js";
import type {
  AssistantTurnInput,
  StartTurnRequest,
  StartTurnResponse,
  TurnEventPayload,
  TurnStreamItem,
  TurnUsage,
} from "../types/turns.js";

const logger = createLogger("AssistantTurnService");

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
  private readonly pollIntervalMs: number;
  private readonly startWindowMs: number;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly newTurnId: () => string;

  constructor(options: AssistantTurnServiceOptions) {
    this.buffer = options.buffer;
    this.model = options.model;
    this.pollIntervalMs = options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
    this.startWindowMs = options.startWindowMs ?? DEFAULT_START_WINDOW_MS;
    this.now = options.now ?? (() => Date.now());
    this.sleep = options.sleep ?? defaultSleep;
    this.newTurnId = options.newTurnId ?? (() => randomUUID());
  }

  /** Assign a turn id and start the model in the background. Resolves before any token exists. */
  async startTurn(request: StartTurnRequest): Promise<StartTurnResponse> {
    const turnId = this.newTurnId();
    void this.runTurn({ turnId, sessionId: request.sessionId, message: request.message });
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

  /** Run the model for one turn. Never rejects: failures are appended as an `error` event. */
  private async runTurn(input: AssistantTurnInput): Promise<void> {
    let usage: TurnUsage = { inputTokens: 0, outputTokens: 0 };
    try {
      for await (const chunk of this.model.streamTurn(input)) {
        if (chunk.kind === "text") {
          await this.buffer.append(input.turnId, {
            event: "token",
            data: { turnId: input.turnId, text: chunk.text },
          });
        } else {
          usage = chunk.usage;
        }
      }
      await this.buffer.append(input.turnId, {
        event: "done",
        data: { turnId: input.turnId, usage },
      });
    } catch (error) {
      logger.warn(`Failed to generate assistant turn ${input.turnId}`, error);
      await this.appendModelFailure(input.turnId);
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
