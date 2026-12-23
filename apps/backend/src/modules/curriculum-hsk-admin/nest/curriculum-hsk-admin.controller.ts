/**
 * @file apps/backend/src/modules/curriculum-hsk-admin/nest/curriculum-hsk-admin.controller.ts
 * @description Epic 48 / Story 48-2 (curriculum edit): the admin HSK-level write routes
 *   `PUT /v1/admin/curriculum/words/:wordId/hsk-level` and
 *   `PUT /v1/admin/curriculum/characters/:characterId/hsk-level` (ROUTE_PATTERNS
 *   `adminCurriculumWordHskLevel`, `adminCurriculumCharacterHskLevel`). Guarded by `AuthGuard` (401
 *   with no token) then `AdminGuard` (403 for a non-admin token). The body is validated here, before
 *   the service, so a refused body writes no audit row. Body: `{ hskLevel: integer }`, from
 *   CURRICULUM_HSK_LEVEL_MIN to CURRICULUM_HSK_LEVEL_MAX.
 */

import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  HttpCode,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  Param,
  Put,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { AdminGuard } from "../../../nest/guards/admin.guard.js";
import { AuthGuard } from "../../../nest/guards/auth-guard.js";
import { AUTH_GUARD_ERRORS } from "../../../nest/guards/auth-guard.shared.js";
import { createLogger } from "../../../shared/utils/logger.js";
import { CurriculumHskAdminService } from "../services/curriculum-hsk-admin.service.js";
import {
  CURRICULUM_HSK_LEVEL_MAX,
  CURRICULUM_HSK_LEVEL_MIN,
  CurriculumItemNotFoundError,
  CurriculumMultiTagConflictError,
  type CharacterHskLevelRow,
  type WordHskLevelRow,
} from "../types/curriculum-hsk.js";

const logger = createLogger("CurriculumHskAdminController");

export const CURRICULUM_UPDATE_ERROR_CODE = "UPDATE_ERROR";
export const CURRICULUM_UPDATE_ERROR_MESSAGE = "Failed to update curriculum HSK level";

/** Longest accepted entity id in the route. */
export const MAX_CURRICULUM_ID_LENGTH = 64;

const BODY_KEYS: ReadonlySet<string> = new Set(["hskLevel"]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalid(detail: string): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: `Failed to update curriculum HSK level: ${detail}`,
  });
}

/** Returns the route id when it is a non-empty, bounded string, or throws a 400. */
export function parseCurriculumId(value: unknown, field: string): string {
  if (
    typeof value !== "string" ||
    value.trim().length === 0 ||
    value.length > MAX_CURRICULUM_ID_LENGTH
  ) {
    throw invalid(
      `${field} must be a non-empty id of ${MAX_CURRICULUM_ID_LENGTH} characters or fewer`,
    );
  }
  return value;
}

/** Returns the validated HSK level, or throws a 400 naming the first invalid part of the body. */
export function parseHskLevelBody(body: unknown): number {
  if (!isPlainObject(body)) {
    throw invalid("body must be an object");
  }
  for (const key of Object.keys(body)) {
    if (!BODY_KEYS.has(key)) {
      throw invalid(`unknown field "${key}"`);
    }
  }
  const { hskLevel } = body;
  if (typeof hskLevel !== "number" || !Number.isInteger(hskLevel)) {
    throw invalid("hskLevel must be an integer");
  }
  if (hskLevel < CURRICULUM_HSK_LEVEL_MIN || hskLevel > CURRICULUM_HSK_LEVEL_MAX) {
    throw invalid(
      `hskLevel must be from ${CURRICULUM_HSK_LEVEL_MIN} to ${CURRICULUM_HSK_LEVEL_MAX}`,
    );
  }
  return hskLevel;
}

function requireActorUserId(req: Request): string {
  const user = req.user as { userId?: unknown } | undefined;
  if (!user || typeof user.userId !== "string") {
    throw new UnauthorizedException(AUTH_GUARD_ERRORS.missing);
  }
  return user.userId;
}

/** Maps a service failure to its HTTP response; anything unknown is a 500 with the fixed message. */
function toHttpError(error: unknown): Error {
  if (error instanceof CurriculumItemNotFoundError) {
    return new NotFoundException({
      code: "NOT_FOUND",
      message: `Failed to update curriculum HSK level: ${error.kind} not found`,
    });
  }
  if (error instanceof CurriculumMultiTagConflictError) {
    return new ConflictException({
      code: "CONFLICT",
      message: "Failed to update curriculum HSK level: word has more than one HSK tag",
    });
  }
  logger.error(CURRICULUM_UPDATE_ERROR_MESSAGE, error);
  return new InternalServerErrorException({
    code: CURRICULUM_UPDATE_ERROR_CODE,
    message: CURRICULUM_UPDATE_ERROR_MESSAGE,
  });
}

@Controller("v1/admin/curriculum")
export class CurriculumHskAdminController {
  constructor(
    @Inject(CurriculumHskAdminService) private readonly service: CurriculumHskAdminService,
  ) {}

  /** PUT /v1/admin/curriculum/words/:wordId/hsk-level: sets the word's level and appends one audit row. */
  @Put("words/:wordId/hsk-level")
  @HttpCode(200)
  @UseGuards(AuthGuard, AdminGuard)
  async setWordHskLevel(
    @Param("wordId") wordIdParam: string,
    @Body() body: unknown,
    @Req() req: Request,
  ): Promise<{ success: true; data: WordHskLevelRow }> {
    const wordId = parseCurriculumId(wordIdParam, "wordId");
    const hskLevel = parseHskLevelBody(body);
    const actorUserId = requireActorUserId(req);
    try {
      const data = await this.service.setWordHskLevel({ actorUserId, wordId, hskLevel });
      return { success: true, data };
    } catch (error) {
      throw toHttpError(error);
    }
  }

  /** PUT /v1/admin/curriculum/characters/:characterId/hsk-level: sets the character's level and appends one audit row. */
  @Put("characters/:characterId/hsk-level")
  @HttpCode(200)
  @UseGuards(AuthGuard, AdminGuard)
  async setCharacterHskLevel(
    @Param("characterId") characterIdParam: string,
    @Body() body: unknown,
    @Req() req: Request,
  ): Promise<{ success: true; data: CharacterHskLevelRow }> {
    const characterId = parseCurriculumId(characterIdParam, "characterId");
    const hskLevel = parseHskLevelBody(body);
    const actorUserId = requireActorUserId(req);
    try {
      const data = await this.service.setCharacterHskLevel({ actorUserId, characterId, hskLevel });
      return { success: true, data };
    } catch (error) {
      throw toHttpError(error);
    }
  }
}
