/**
 * @file apps/backend/src/modules/review/nest/review-nest.controller.ts
 * @description NestJS controller for the review module (Story 24-11 — Review
 * Port + SRS Schema). Same query/body parsing + string coercion, same service
 * delegation, same 2xx JSON, same 4xx `code`/`message` (the global 24-3
 * `AppExceptionFilter` serializes thrown `HttpException`s into the
 * `{ code, message, requestId }` envelope; `code`/`message` are byte-for-byte
 * equal to the previous surface's legacy `{ error, code }` body).
 *
 * Routes (ROUTE_PATTERNS):
 *   - `GET  /v1/review/items`     → `@Get("items")`
 *   - `GET  /v1/review/due-count` → `@Get("due-count")`
 *   - `POST /v1/review/result`    → `@Post("result")`
 *
 * Guard mapping:
 * all three routes →
 * `@UseGuards(RequireAuthGuard)` — the calibrated guest-rejecting guard (24-5).
 * Review is user-scoped SRS state + a write surface (S11/P11: guests never
 * reach endpoints that persist their state), so a guest is rejected 401
 * (AUTH_REQUIRED) before the controller — matching Express `requireAuth`.
 *
 * Structural P0-1 fix (Story 24-11 — defense-in-depth beyond the 24-1
 * stopgap): the `RequireAuthGuard` guarantees `req.userId` is present before
 * the controller runs, so it is TYPED `string` here (the guard is the
 * type/guard-level rejection of `undefined` — `undefined` cannot reach the
 * repository through a Nest route). The `if (!userId)` 401 check is kept as
 * defense-in-depth (unreachable under the guard). The repository ALSO
 * structurally rejects `undefined` userId (shared 24-1 check) — the Nest path
 * never leaks.
 */

import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Inject,
  InternalServerErrorException,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { ERROR_MESSAGES, isSkillDimension } from "@mandarin/shared-constants";
import { createLogger } from "../../../shared/utils/logger.js";
import { ReviewService } from "../services/ReviewService.js";
import type { RatingInput } from "../types/review.js";
import { HandwritingSuppressedError } from "../services/handwriting-suppressed.error.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";

const logger = createLogger("ReviewNestController");

export const REVIEW_DEFAULT_LIMIT = 20;
export const REVIEW_MIN_LIMIT = 1;
export const REVIEW_MAX_LIMIT = 100;

function invalidReviewItemsQuery(): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: "Failed to validate review items",
  });
}

/**
 * Parse and validate the optional `limit` query parameter (Epic 35 / Story
 * 35-3, F6): default 20, integer range 1–100 inclusive; anything else is a
 * fail-fast 400 `VALIDATION_ERROR`.
 */
export function parseReviewLimit(raw: unknown): number {
  if (raw === undefined) return REVIEW_DEFAULT_LIMIT;
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) {
    throw invalidReviewItemsQuery();
  }
  const limit = Number(raw);
  if (!Number.isInteger(limit) || limit < REVIEW_MIN_LIMIT || limit > REVIEW_MAX_LIMIT) {
    throw invalidReviewItemsQuery();
  }
  return limit;
}

/**
 * Validate the optional `responseMs` body field (Epic 32 / Story 32-5):
 * absent is valid; when present it must be a non-negative finite number.
 */
function parseOptionalResponseMs(value: unknown): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to validate review rating",
    });
  }
  return value;
}

/**
 * Validate the optional `skillDimension` body field (Epic 35 / Story 35-3,
 * F2): absent/null = legacy (`null`) row; when present it must be one of the
 * closed `SKILL_DIMENSIONS`.
 */
function parseOptionalSkillDimension(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (!isSkillDimension(value)) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to validate review rating",
    });
  }
  return value as string;
}

/**
 * NestJS controller for the review module (Story 24-11).
 */
@Controller("v1/review")
export class ReviewNestController {
  constructor(@Inject(ReviewService) private readonly reviewService: ReviewService) {}

  /**
   * GET /v1/review/items
   * Fetch review items for the authenticated user (source "due"/"recent"/"all",
   * optional type prefix + limit). requireAuth — user-scoped SRS reads.
   */
  @Get("items")
  @UseGuards(RequireAuthGuard)
  async getReviewItems(
    @Query("source") sourceQuery: unknown,
    @Query("type") typeQuery: unknown,
    @Query("limit") limitQuery: unknown,
    @Req() req: Request,
  ): Promise<unknown> {
    // Structural P0-1 (24-11): RequireAuthGuard guarantees req.userId — typed
    // string. The 401 below is defense-in-depth mirroring the Express
    // controller (unreachable under the guard).
    const userId = req.userId as string;
    if (!userId) {
      throw new UnauthorizedException({ code: "AUTH_ERROR", message: "Authentication required" });
    }

    const source = typeof sourceQuery === "string" ? sourceQuery : undefined;
    const type = typeof typeQuery === "string" ? typeQuery : undefined;
    const limit = parseReviewLimit(limitQuery);

    try {
      const items = await this.reviewService.getReviewItems(userId, {
        source: source || "due",
        type: type || "",
        limit,
      });
      return items;
    } catch (error) {
      logger.error("Error fetching review items", error);
      throw new InternalServerErrorException({
        code: "LOAD_FAILED",
        message: "Failed to fetch review items",
      });
    }
  }

  /**
   * POST /v1/review/result
   * Record a rating (again/good/easy) for a review item and compute the next
   * review date. requireAuth — writes user-scoped SRS state.
   */
  @Post("result")
  @HttpCode(200) // Express `res.status(200).json(result)` — Nest's default POST status is 201
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async recordRating(
    @Body()
    body: {
      itemType?: string;
      itemId?: string;
      rating?: string;
      responseMs?: number;
      skillDimension?: string | null;
    },
    @Req() req: Request,
  ): Promise<unknown> {
    const userId = req.userId as string;
    if (!userId) {
      throw new UnauthorizedException({ code: "AUTH_ERROR", message: "Authentication required" });
    }

    const { itemType, itemId, rating } = body ?? {};
    const responseMs = parseOptionalResponseMs(body?.responseMs);
    const skillDimension = parseOptionalSkillDimension(body?.skillDimension);

    try {
      // The service validates itemType/itemId/rating at runtime (400
      // MISSING_FIELDS); mirror the Express controller's any-typed `req.body`
      // pass-through exactly. `responseMs` (Epic 32 / Story 32-5) and
      // `skillDimension` (Epic 35 / Story 35-3, F2) are optional and only
      // attached when supplied so existing bodies are unchanged.
      const ratingInput = { itemType, itemId, rating } as RatingInput;
      if (responseMs !== undefined) {
        ratingInput.responseMs = responseMs;
      }
      if (skillDimension !== undefined) {
        ratingInput.skillDimension = skillDimension;
      }
      const result = await this.reviewService.recordRating(userId, ratingInput);
      return result;
    } catch (error) {
      if (error instanceof HandwritingSuppressedError) {
        throw new ForbiddenException({
          code: "HANDWRITING_SUPPRESSED",
          message: ERROR_MESSAGES.HANDWRITING_SUPPRESSED,
        });
      }
      if (
        error instanceof Error &&
        (error.message?.startsWith("itemType") || error.message?.startsWith("rating must be"))
      ) {
        throw new BadRequestException({ code: "MISSING_FIELDS", message: error.message });
      }
      if (
        error instanceof Error &&
        error.message?.startsWith("Failed to record rating: skillDimension")
      ) {
        throw new BadRequestException({
          code: "VALIDATION_ERROR",
          message: "Failed to validate review rating",
        });
      }
      logger.error("Error recording rating", error);
      throw new InternalServerErrorException({
        code: "UPDATE_FAILED",
        message: "Failed to record rating",
      });
    }
  }

  /**
   * GET /v1/review/due-count
   * Count the authenticated user's due SRS rows (optional type prefix).
   * requireAuth — user-scoped SRS count.
   */
  @Get("due-count")
  @UseGuards(RequireAuthGuard)
  async getDueCount(@Query("type") typeQuery: unknown, @Req() req: Request): Promise<unknown> {
    const userId = req.userId as string;
    if (!userId) {
      throw new UnauthorizedException({ code: "AUTH_ERROR", message: "Authentication required" });
    }

    const type = typeof typeQuery === "string" ? typeQuery : undefined;

    try {
      const count = await this.reviewService.getDueCount(userId, type || "");
      return { count };
    } catch (error) {
      logger.error("Error fetching due count", error);
      throw new InternalServerErrorException({
        code: "LOAD_FAILED",
        message: "Failed to fetch due count",
      });
    }
  }
}
