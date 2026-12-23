/**
 * @file apps/backend/src/modules/assistant/nest/assistant-turns.controller.ts
 * @description NestJS controller for the assistant conversation transport (Epic 43 / Story 43-01, D2, D4).
 *
 * Routes (ROUTE_PATTERNS.assistantTurns / assistantTurnEvents):
 *   - `POST /v1/assistant/turns`               → `202 {turnId}`. `@UseGuards(OptionalAuthGuard)`.
 *   - `GET  /v1/assistant/turns/:turnId/events` → `text/event-stream` via `@Sse`. Named events
 *     `token`, `done`, `error`; `Last-Event-ID` replays from the buffer. The turn id is a random v4
 *     UUID, which is the capability for the read.
 *
 * Input is validated here at the boundary (fail-fast). Error bodies use `{code, message}`, not the
 * REST `{success, data}` envelope, and messages follow "Failed to {action} {resource}".
 */

import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  InternalServerErrorException,
  Param,
  Headers,
  Post,
  Req,
  Sse,
  UseGuards,
  type MessageEvent,
} from "@nestjs/common";
import type { Request } from "express";
import { from, map, type Observable } from "rxjs";
import { createLogger } from "../../../shared/utils/logger.js";
import { OptionalAuthGuard } from "../../../nest/guards/optional-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { buildAIUsageContext, type AIUsageContext } from "../../ai/index.js";
import { AssistantTurnService } from "../services/AssistantTurnService.js";
import { TurnQuotaRefusedError, turnQuotaErrorBody } from "../services/turn-quota.js";
import type { ConversationOwner } from "../types/conversation-memory.js";
import {
  TURN_MESSAGE_MAX_LENGTH,
  TURN_SESSION_ID_MAX_LENGTH,
  type StartTurnRequest,
  type StartTurnResponse,
  type TurnStreamItem,
} from "../types/turns.js";

const logger = createLogger("AssistantTurnsController");

const START_TURN_ALLOWED_KEYS: ReadonlySet<string> = new Set(["sessionId", "message"]);

const TURN_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const LAST_EVENT_ID_PATTERN = /^\d+$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Returns the validated start-turn request, or throws a 400 naming the first invalid field. */
export function parseStartTurnBody(body: unknown): StartTurnRequest {
  if (!isPlainObject(body)) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to start assistant turn: body must be an object",
    });
  }
  for (const key of Object.keys(body)) {
    if (!START_TURN_ALLOWED_KEYS.has(key)) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: `Failed to start assistant turn: unknown field "${key}"`,
      });
    }
  }
  const { sessionId, message } = body;
  if (typeof sessionId !== "string" || sessionId.trim() === "") {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to start assistant turn: sessionId must be a non-empty string",
    });
  }
  if (sessionId.length > TURN_SESSION_ID_MAX_LENGTH) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: `Failed to start assistant turn: sessionId must be ${TURN_SESSION_ID_MAX_LENGTH} characters or fewer`,
    });
  }
  if (typeof message !== "string" || message.trim() === "") {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to start assistant turn: message must be a non-empty string",
    });
  }
  if (message.trim().length > TURN_MESSAGE_MAX_LENGTH) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: `Failed to start assistant turn: message must be ${TURN_MESSAGE_MAX_LENGTH} characters or fewer`,
    });
  }
  return { sessionId, message };
}

/** Returns the validated turn id, or throws a 400 when it is not a UUID. */
export function parseTurnId(turnId: string): string {
  if (!TURN_ID_PATTERN.test(turnId)) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to stream turn events: turnId must be a UUID",
    });
  }
  return turnId;
}

/**
 * Returns the replay cursor from the `Last-Event-ID` header: 0 when absent, else the sequence of the
 * last event the client received. Anything other than a non-negative integer is a 400.
 */
export function parseLastEventId(raw: string | undefined): number {
  if (raw === undefined || raw === "") return 0;
  if (!LAST_EVENT_ID_PATTERN.test(raw)) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to stream turn events: Last-Event-ID must be a non-negative integer",
    });
  }
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed)) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to stream turn events: Last-Event-ID must be a non-negative integer",
    });
  }
  return parsed;
}

/** Maps one stream item to an SSE message: named event, JSON data, and `id` when it is stored. */
export function toMessageEvent(item: TurnStreamItem): MessageEvent {
  const message: MessageEvent = {
    type: item.payload.event,
    data: item.payload.data,
  };
  if (item.seq !== null) {
    message.id = String(item.seq);
  }
  return message;
}

/**
 * Maps the request's usage context to the conversation owner that scopes session memory (D5): the
 * registered `userId` when present, else the server-derived `guestKey`. Throws when neither is set.
 */
export function conversationOwnerFromUsage(usage: AIUsageContext): ConversationOwner {
  if (typeof usage.userId === "string") {
    return { userId: usage.userId };
  }
  if (typeof usage.guestKey === "string") {
    return { guestKey: usage.guestKey };
  }
  throw new Error("Failed to resolve conversation owner: no userId or guestKey on the request");
}

/**
 * Maps a quota refusal to the POST response: HTTP 429 with the `{code, message}` body, where `code` is
 * the decision reason (for example `conversation_quota_exhausted`). Not the REST envelope (D4).
 */
export function toTurnQuotaHttpException(refusal: TurnQuotaRefusedError): HttpException {
  return new HttpException(turnQuotaErrorBody(refusal.decision), HttpStatus.TOO_MANY_REQUESTS);
}

@Controller("v1/assistant")
export class AssistantTurnsController {
  constructor(@Inject(AssistantTurnService) private readonly turnService: AssistantTurnService) {}

  /**
   * POST /v1/assistant/turns
   * Start one turn and return its id with HTTP 202. The reply streams on the events route. The owner
   * (registered user or guest key) is read from the request, never from the body, and scopes the memory.
   * The turn is consumed from `IAIQuota` before it starts; a denial answers 429 `{code, message}`.
   */
  @Post("turns")
  @HttpCode(202)
  @UseGuards(OptionalAuthGuard, DenyAdminStudyWriteGuard)
  async startTurn(@Body() body: unknown, @Req() req: Request): Promise<StartTurnResponse> {
    const request = parseStartTurnBody(body);
    try {
      const owner = conversationOwnerFromUsage(buildAIUsageContext(req));
      return await this.turnService.startTurn(request, owner);
    } catch (err) {
      if (err instanceof TurnQuotaRefusedError) {
        throw toTurnQuotaHttpException(err);
      }
      logger.error("Failed to start assistant turn", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to start assistant turn",
      });
    }
  }

  /**
   * GET /v1/assistant/turns/:turnId/events
   * Stream one turn as named SSE events, replaying after `Last-Event-ID` when the header is present.
   */
  @Sse("turns/:turnId/events")
  streamTurnEvents(
    @Param("turnId") turnId: string,
    @Headers("last-event-id") lastEventId?: string,
  ): Observable<MessageEvent> {
    const validTurnId = parseTurnId(turnId);
    const afterSeq = parseLastEventId(lastEventId);
    return from(this.turnService.replay(validTurnId, afterSeq)).pipe(map(toMessageEvent));
  }
}
