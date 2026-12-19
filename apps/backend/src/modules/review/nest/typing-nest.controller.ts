/**
 * @file apps/backend/src/modules/review/nest/typing-nest.controller.ts
 * @description `POST /v1/study/typing/verify` (Epic 40 / Story 40-3;
 * `ROUTE_PATTERNS.studyTypingVerify`).
 *
 * Guards: `RequireAuthGuard` (user-scoped SRS write; guests get 401).
 *
 * Errors: 400 `VALIDATION_ERROR` (body), 404 `NOT_FOUND` (unknown item),
 * 500 `UPDATE_FAILED`.
 */
import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { ERROR_MESSAGES } from "@mandarin/shared-constants";
import { createLogger } from "../../../shared/utils/logger.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import {
  TypingItemNotFoundError,
  TypingVerifyService,
  type TypingVerifyInput,
  type TypingVerifyResult,
} from "../services/TypingVerifyService.js";

const logger = createLogger("TypingNestController");

function invalidBody(): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: "Failed to validate typing verification",
  });
}

/** Fail-fast body validation at the controller boundary. */
export function parseTypingVerifyBody(body: unknown): TypingVerifyInput {
  if (typeof body !== "object" || body === null) throw invalidBody();
  const { itemId, candidate } = body as Record<string, unknown>;
  if (
    typeof itemId !== "string" ||
    itemId.trim() === "" ||
    typeof candidate !== "string" ||
    candidate.trim() === ""
  ) {
    throw invalidBody();
  }
  return { itemId, candidate };
}

@Controller("v1/study/typing")
export class TypingNestController {
  constructor(
    @Inject(TypingVerifyService)
    private readonly typingVerifyService: TypingVerifyService,
  ) {}

  @Post("verify")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard)
  async verify(@Body() body: unknown, @Req() req: Request): Promise<TypingVerifyResult> {
    const userId = req.userId as string;
    if (!userId) {
      throw new UnauthorizedException({ code: "AUTH_ERROR", message: "Authentication required" });
    }
    const input = parseTypingVerifyBody(body);

    try {
      return await this.typingVerifyService.verify(userId, input);
    } catch (error) {
      if (error instanceof TypingItemNotFoundError) {
        throw new NotFoundException({
          code: "NOT_FOUND",
          message: ERROR_MESSAGES.NOT_FOUND,
        });
      }
      logger.error("Error verifying typing", error);
      throw new InternalServerErrorException({
        code: "UPDATE_FAILED",
        message: "Failed to verify typing",
      });
    }
  }
}
