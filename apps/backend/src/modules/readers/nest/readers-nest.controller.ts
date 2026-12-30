/**
 * @file apps/backend/src/modules/readers/nest/readers-nest.controller.ts
 * @description NestJS controller for the readers module (Story 24-12 — Readers
 * Port). All 11 routes verbatim: same query/body/path parsing + string
 * coercion, same service delegation, same 2xx JSON (incl.
 * `formatPassageResponse` date serialization), same 4xx/5xx `code`/`message`
 * (the global 24-3 `AppExceptionFilter` serializes thrown `HttpException`s
 * into the `{ code, message, requestId }` envelope; `code`/`message` are
 * byte-for-byte equal to the previous surface's legacy `{ error, code }` body).
 *
 * Routes (ROUTE_PATTERNS):
 *   - `GET    /v1/readers/passages`                    → optionalAuth (F5)
 *   - `GET    /v1/readers/passages/:id`                → optionalAuth (F5)
 *   - `GET    /v1/readers/words/:glyph`                → optionalAuth (Story 39-3: saveDimension null for a guest)
 *   - `POST   /v1/readers/words/:wordId/save`          → requireAuth (Story 39-3 save path: dimension derived server-side from the track)
 *   - `POST   /v1/readers/words/:wordId/reveal`        → requireAuth (Story 40-4: logs `pinyin_reveal_logged` via ActivityService, 204)
 *   - `GET    /v1/readers/recommendations`             → optionalAuth (Story 39-6: guest or no studied word → empty list)
 *   - `POST   /v1/readers/passages/:id/audio`          → optionalAuth (calibrated F5: cache-first free for guests)
 *   - `POST   /v1/readers/generate`                    → requireAuth (shared daily AI quota + 5-passage storage cap)
 *   - `GET    /v1/readers/sessions/:passageId`         → requireAuth
 *   - `PUT    /v1/readers/sessions/:passageId`         → requireAuth
 *   - `POST   /v1/readers/sessions/:passageId/complete`→ requireAuth
 *   - `GET    /v1/readers/bookmarks`                   → requireAuth
 *   - `POST   /v1/readers/bookmarks`                   → requireAuth
 *   - `DELETE /v1/readers/bookmarks/by-passage/:passageId` → requireAuth
 *   - `GET    /v1/readers/bookmarks/by-passage/:passageId` → requireAuth
 *
 * Guard mapping:
 * the three public-ish
 * reads (`passages`, `passages/:id`, `passages/:id/audio`) → the CALIBRATED
 * `OptionalAuthGuard` (24-5) — a guest (no/bad token) proceeds with
 * `req.userId` UNDEFINED, never 401 (F5 cache-first free-for-guests on the
 * audio route). The user-scoped / cost-bearing routes (generate, sessions,
 * bookmarks) → `RequireAuthGuard` (calibrated guest-rejecting: 401
 * `AUTH_REQUIRED` before the controller, matching Express `requireAuth`).
 *
 * The `if (!userId)` 401 `AUTH_ERROR` checks on the user-scoped routes are
 * defense-in-depth (unreachable under `RequireAuthGuard`). Status-code parity:
 * `@HttpCode(200)` on the POST audio/complete routes (Nest's POST default
 * 201), `@HttpCode(201)` on generate/addBookmark (the previous surface used
 * `res.status(201)`), `@HttpCode(204)` on the bookmark DELETE (the previous
 * surface used `res.status(204).send()`).
 */

import {
  BadGatewayException,
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpException,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  Post,
  Put,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { createLogger } from "../../../shared/utils/logger.js";
import { ReadersService } from "../services/ReadersService.js";
import { ActivityService } from "../../activity/index.js";
import { OptionalAuthGuard } from "../../../nest/guards/optional-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { buildAIUsageContext } from "../../ai/index.js";
import {
  PassageNotFoundError,
  RateLimitExceededError,
  PassageGenerationError,
  ValidationError,
  WordNotFoundError,
} from "../types/readers-errors.js";
import type {
  PassageResponseData,
  PassageReadModel,
  PassageListItem,
  PassageRecommendation,
  WordLookupData,
  WordSaveData,
} from "../types/readers.js";
import type { PassageAudioResponse } from "../types/readers-audio.js";
import { isWordGlyph, isWordId } from "../services/wordLookup.js";

const logger = createLogger("ReadersNestController");

/** Longest accepted `surface` on the reveal route (Epic 40 / Story 40-4). */
const REVEAL_SURFACE_MAX_LENGTH = 64;

/**
 * NestJS controller for the readers module (Story 24-12).
 */
@Controller("v1/readers")
export class ReadersNestController {
  constructor(
    @Inject(ReadersService) private readonly readersService: ReadersService,
    @Inject(ActivityService) private readonly activityService: ActivityService,
  ) {}

  /**
   * Format a passage service result into the standard API response shape —
   * byte-for-byte the Express `ReadersController.formatPassageResponse`: strips
   * the raw `content` field and serializes Date objects to ISO strings.
   */
  private formatPassageResponse(result: PassageReadModel): { data: PassageResponseData } {
    const { content: _content, ...passageWithoutContent } = result.passage;
    return {
      data: {
        ...passageWithoutContent,
        generatedAt: result.passage.generatedAt.toISOString(),
        createdAt: result.passage.createdAt.toISOString(),
        updatedAt: result.passage.updatedAt.toISOString(),
        lastAccessedAt: result.passage.lastAccessedAt?.toISOString() ?? null,
        mode: result.mode,
        sentences: result.enrichedSentences,
        segments: result.segments,
        hskProfile: result.hskProfile,
      },
    };
  }

  /**
   * GET /v1/readers/passages
   * List passages, optionally filtered by ?hskLevel=N. optionalAuth (F5).
   *
   * Visibility: a passage is listed only when it is shared (`generatedById` is null)
   * or generated by the caller. The predicate runs in `ReadersRepository.findPassages`,
   * so a guest sees shared passages only and never another user's generated passage.
   * The service then drops the caller's own generated passages from this list.
   */
  @Get("passages")
  @UseGuards(OptionalAuthGuard)
  async listPassages(
    @Query("hskLevel") rawLevel: unknown,
    @Req() req: Request,
  ): Promise<{ data: PassageListItem[] }> {
    const hskLevel = rawLevel !== undefined ? Number(rawLevel) : undefined;
    const userId = req.userId;

    // Validate hskLevel if provided (verbatim Express controller).
    if (hskLevel !== undefined && (isNaN(hskLevel) || hskLevel < 1 || hskLevel > 6)) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to list passages",
      });
    }

    try {
      const passages = await this.readersService.listPassages(hskLevel, userId);
      return { data: passages };
    } catch (err) {
      logger.error("Failed to list passages", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to list passages",
      });
    }
  }

  /**
   * GET /v1/readers/passages/:id
   * Get a single passage with segmented result, HSK profile, the server-derived
   * render `mode` and per-token `pillEligible`. optionalAuth (F5) — a guest reads
   * without a userId (no per-word known status, `pinyin_assisted`, no pills).
   *
   * The endpoint takes NO query parameters: the mode is the server's decision, so
   * any query string (including a client-supplied `mode`) is rejected with 400.
   */
  @Get("passages/:id")
  @UseGuards(OptionalAuthGuard)
  async getPassage(@Req() req: Request): Promise<{ data: PassageResponseData }> {
    if (Object.keys(req.query ?? {}).length > 0) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to get passage",
      });
    }

    const id = String(req.params.id);
    const userId = req.userId;

    if (!id) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to get passage",
      });
    }

    try {
      const result = await this.readersService.getPassage(id, userId);
      // Story 40-5: the dependency-ratio denominator. Fire-and-forget, signed-in only.
      if (userId) {
        this.activityService.record(userId, {
          type: "reader_tokens_opened",
          payload: { passageId: id, tokenCount: result.passage.wordCount },
        });
      }
      return this.formatPassageResponse(result);
    } catch (err) {
      if (err instanceof PassageNotFoundError) {
        throw new NotFoundException({ code: "NOT_FOUND", message: "Failed to get passage" });
      }
      logger.error("Failed to get passage", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to get passage",
      });
    }
  }

  /**
   * POST /v1/readers/passages/:id/audio
   * Get audio URLs for all sentences in a passage. Two-tier fallback: GCS →
   * on-demand TTS. optionalAuth (calibrated F5): user and guest share identical
   * audio access — a guest (no/bad token) NEVER 401s and gets cache-first free
   * reads (GCS cold-cache is the cost protector). Returns per-sentence source
   * status — never 5xx for audio infra failures. `@HttpCode(200)` mirrors the
   * Express `res.json(...)` (Nest's POST default is 201).
   */
  @Post("passages/:id/audio")
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard)
  async getPassageAudio(@Req() req: Request): Promise<{ data: PassageAudioResponse }> {
    const id = String(req.params.id);
    const userId = req.userId;

    if (!id) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to get passage audio",
      });
    }

    try {
      // Guest-vs-user attribution + request idempotency key for the TTS
      // synthesis branch (cache hits never consume or log — Story 34-7). The
      // caller's identity scopes which passages are readable (shared or own).
      const result = await this.readersService.getPassageAudio(
        id,
        buildAIUsageContext(req),
        userId,
      );
      return { data: result };
    } catch (err) {
      if (err instanceof PassageNotFoundError) {
        throw new NotFoundException({
          code: "NOT_FOUND",
          message: "Failed to get passage audio",
        });
      }
      // A TTS quota denial (429 QUOTA_EXHAUSTED / AI_CACHE_ONLY) passes
      // through unchanged — it is a client-facing quota answer, not a 500.
      if (err instanceof HttpException) {
        throw err;
      }
      logger.error("Failed to get passage audio", err);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to get passage audio",
      });
    }
  }

  /**
   * POST /v1/readers/generate
   * Generate a new passage on a given topic. Auth-only. Body: { topic }.
   * Gated by the shared daily AI quota (`IAIQuota.consume` → 429
   * `QUOTA_EXHAUSTED`) and the 5-passage storage cap (`MAX_USER_PASSAGES`,
   * 429 `RATE_LIMIT`). `@HttpCode(201)` mirrors the Express
   * `res.status(201).json(...)`.
   */
  @Post("generate")
  @HttpCode(201)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async generatePassage(
    @Body() body: { topic?: unknown },
    @Req() req: Request,
  ): Promise<{ data: PassageResponseData }> {
    const userId = req.userId as string;
    if (!userId) {
      throw new UnauthorizedException({
        code: "AUTH_ERROR",
        message: "Failed to generate passage",
      });
    }

    const { topic } = body ?? {};

    // Validate topic (verbatim Express controller).
    if (!topic || typeof topic !== "string" || topic.trim().length === 0) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to generate passage",
      });
    }

    if (topic.length > 100) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to generate passage",
      });
    }

    try {
      const result = await this.readersService.generatePassage(topic.trim(), userId);
      return this.formatPassageResponse(result);
    } catch (err) {
      // 429 — shared AI quota denial (QUOTA_EXHAUSTED / AI_CACHE_ONLY) or any
      // other HttpException passes through unchanged.
      if (err instanceof HttpException) {
        throw err;
      }
      // 429 — the 5-passage storage cap (`MAX_USER_PASSAGES`, kept):
      // `ReadersService.checkStorageLimit` throws RateLimitExceededError,
      // mapped to 429 RATE_LIMIT.
      if (err instanceof RateLimitExceededError) {
        throw new HttpException({ code: "RATE_LIMIT", message: "Failed to generate passage" }, 429);
      }
      // 502 — Gemini generation/parsing failure.
      if (err instanceof PassageGenerationError) {
        throw new BadGatewayException({
          code: "GENERATION_ERROR",
          message: "Failed to generate passage",
        });
      }
      logger.error("Failed to generate passage", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to generate passage",
      });
    }
  }

  /**
   * GET /v1/readers/words/:glyph
   * Word lookup for the reader's tap-to-reveal: pinyin, tone numbers, gloss, the
   * word id and the server-derived `saveDimension`. optionalAuth — a guest looks up
   * with `saveDimension` `null`. The endpoint takes NO query parameters: any query
   * string, including a client-supplied `saveDimension`, is rejected with 400, and
   * the dimension is never read from the request. The glyph is validated at this
   * boundary (Hanzi, 1-10 characters) before the service is called.
   */
  @Get("words/:glyph")
  @UseGuards(OptionalAuthGuard)
  async getWord(@Req() req: Request): Promise<{ data: WordLookupData }> {
    if (Object.keys(req.query ?? {}).length > 0) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to get word",
      });
    }

    const glyph = String(req.params.glyph ?? "");
    if (!isWordGlyph(glyph)) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to get word",
      });
    }

    const userId = req.userId;

    try {
      const result = await this.readersService.lookupWord(glyph, userId);
      return { data: result };
    } catch (err) {
      if (err instanceof WordNotFoundError) {
        throw new NotFoundException({ code: "NOT_FOUND", message: "Failed to get word" });
      }
      logger.error("Failed to get word", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to get word",
      });
    }
  }

  /**
   * POST /v1/readers/words/:wordId/save
   * One-tap save of a tapped word into the review queue (Epic 39 / Story 39-3, save
   * path). requireAuth: a guest is rejected 401 by the guard before this runs. The
   * endpoint takes NO query parameters and NO body fields: a client-supplied
   * `saveDimension` (or any other field) is rejected with 400, and the dimension is
   * derived server-side from the caller's track. `@HttpCode(200)` because the save
   * returns the queued word, not a newly created resource.
   */
  @Post("words/:wordId/save")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async saveWord(@Body() body: unknown, @Req() req: Request): Promise<{ data: WordSaveData }> {
    if (Object.keys(req.query ?? {}).length > 0) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to save word",
      });
    }

    const hasBodyFields =
      body !== undefined &&
      body !== null &&
      !(typeof body === "object" && !Array.isArray(body) && Object.keys(body).length === 0);
    if (hasBodyFields) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to save word",
      });
    }

    const userId = req.userId as string;
    if (!userId) {
      throw new UnauthorizedException({
        code: "AUTH_ERROR",
        message: "Failed to save word",
      });
    }

    const wordId = String(req.params.wordId ?? "");
    if (!isWordId(wordId)) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to save word",
      });
    }

    try {
      const data = await this.readersService.saveWord(userId, wordId);
      return { data };
    } catch (err) {
      if (err instanceof WordNotFoundError) {
        throw new NotFoundException({ code: "NOT_FOUND", message: "Failed to save word" });
      }
      if (err instanceof ValidationError) {
        throw new BadRequestException({ code: "VALIDATION_ERROR", message: "Failed to save word" });
      }
      logger.error("Failed to save word", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to save word",
      });
    }
  }

  /**
   * POST /v1/readers/words/:wordId/reveal
   * Logs one Pinyin reveal tap as a `pinyin_reveal_logged` activity event (Epic 40 /
   * Story 40-4). Body: `{ surface }` only; `itemId` is the tapped word id from the path.
   * requireAuth: the event is keyed to a learner, so a guest is rejected 401 by the guard.
   * An unknown word id answers 404 NOT_FOUND and logs nothing (Story 40-4 fix).
   * The write goes only through `ActivityService.record`. It is best-effort: `record`
   * never throws and logs a failed persistence, so the reveal still answers 204.
   * `@HttpCode(204)` because the reveal returns nothing to the reader.
   */
  @Post("words/:wordId/reveal")
  @HttpCode(204)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async recordReveal(@Body() body: unknown, @Req() req: Request): Promise<void> {
    if (Object.keys(req.query ?? {}).length > 0) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to record reveal",
      });
    }

    const userId = req.userId as string;
    if (!userId) {
      throw new UnauthorizedException({
        code: "AUTH_ERROR",
        message: "Failed to record reveal",
      });
    }

    const wordId = String(req.params.wordId ?? "");
    if (!isWordId(wordId)) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to record reveal",
      });
    }

    const surface =
      body !== null && typeof body === "object" && !Array.isArray(body)
        ? (body as { surface?: unknown }).surface
        : undefined;
    const hasOnlySurface =
      body !== null &&
      typeof body === "object" &&
      !Array.isArray(body) &&
      Object.keys(body).length === 1 &&
      Object.keys(body)[0] === "surface";
    if (
      !hasOnlySurface ||
      typeof surface !== "string" ||
      surface.trim().length === 0 ||
      surface.length > REVEAL_SURFACE_MAX_LENGTH
    ) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to record reveal",
      });
    }

    try {
      await this.readersService.assertWordExists(wordId);
    } catch (err) {
      if (err instanceof WordNotFoundError) {
        throw new NotFoundException({ code: "NOT_FOUND", message: "Failed to record reveal" });
      }
      logger.error("Failed to look up word for reveal", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to record reveal",
      });
    }

    // `record` never throws: it is synchronous fire-and-forget and logs its own
    // persistence failures, so the reveal still answers 204 when the write fails.
    this.activityService.record(userId, {
      type: "pinyin_reveal_logged",
      payload: { surface: surface.trim(), itemId: wordId },
    });
  }

  /**
   * GET /v1/readers/recommendations
   * Up to three passages recommended from the caller's studied words (Epic 39 /
   * Story 39-6). Optional auth: a guest, or a signed-in caller with no studied word,
   * gets `{ data: [] }` (200, not an error), and the service is not called. The
   * endpoint takes NO query parameters: a client-supplied user or studied-set value is
   * rejected with 400 and never read; the identity is the authenticated `req.userId`.
   */
  @Get("recommendations")
  @UseGuards(OptionalAuthGuard)
  async getRecommendations(@Req() req: Request): Promise<{ data: PassageRecommendation[] }> {
    if (Object.keys(req.query ?? {}).length > 0) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to get recommendations",
      });
    }

    const userId = req.userId;
    if (!userId) {
      return { data: [] };
    }

    try {
      const data = await this.readersService.recommendPassages(userId);
      return { data };
    } catch (err) {
      logger.error("Failed to get recommendations", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to get recommendations",
      });
    }
  }

  // ── Reading Session Handlers ───────────────────────────────────────────

  /**
   * GET /v1/readers/sessions/:passageId
   * Get or create a reading session. Returns { currentSentence, isCompleted }.
   * requireAuth — user-scoped reading progress.
   */
  @Get("sessions/:passageId")
  @UseGuards(RequireAuthGuard)
  async getSession(
    @Req() req: Request,
  ): Promise<{ data: { currentSentence: number; isCompleted: boolean } }> {
    const userId = req.userId as string;
    if (!userId) {
      throw new UnauthorizedException({ code: "AUTH_ERROR", message: "Failed to get session" });
    }
    const passageId = String(req.params.passageId);
    if (!passageId) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to get session",
      });
    }

    try {
      const session = await this.readersService.getOrCreateSession(userId, passageId);
      return { data: session };
    } catch (err) {
      if (err instanceof PassageNotFoundError) {
        throw new NotFoundException({ code: "NOT_FOUND", message: "Failed to get session" });
      }
      logger.error("Failed to get session", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to get session",
      });
    }
  }

  /**
   * PUT /v1/readers/sessions/:passageId
   * Update reading position. Body: { currentSentence: number }. requireAuth.
   */
  @Put("sessions/:passageId")
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async updateSession(
    @Body() body: { currentSentence?: unknown },
    @Req() req: Request,
  ): Promise<{ data: { currentSentence: number; isCompleted: boolean } }> {
    const userId = req.userId as string;
    if (!userId) {
      throw new UnauthorizedException({
        code: "AUTH_ERROR",
        message: "Failed to update session",
      });
    }
    const passageId = String(req.params.passageId);
    if (!passageId) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to update session",
      });
    }

    const { currentSentence } = body ?? {};
    if (
      typeof currentSentence !== "number" ||
      !Number.isInteger(currentSentence) ||
      currentSentence < 0
    ) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to update session",
      });
    }

    try {
      const result = await this.readersService.updatePosition(userId, passageId, currentSentence);
      return { data: result };
    } catch (err) {
      if (err instanceof PassageNotFoundError) {
        throw new NotFoundException({ code: "NOT_FOUND", message: "Failed to update session" });
      }
      logger.error("Failed to update session", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to update session",
      });
    }
  }

  /**
   * POST /v1/readers/sessions/:passageId/complete
   * Mark a passage as completed (idempotent). Returns { passageId }. requireAuth.
   * `@HttpCode(200)` mirrors the Express `res.json(...)`.
   */
  @Post("sessions/:passageId/complete")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async completePassage(@Req() req: Request): Promise<{ data: { passageId: string } }> {
    const userId = req.userId as string;
    if (!userId) {
      throw new UnauthorizedException({
        code: "AUTH_ERROR",
        message: "Failed to complete passage",
      });
    }
    const passageId = String(req.params.passageId);
    if (!passageId) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to complete passage",
      });
    }

    try {
      const result = await this.readersService.markCompleted(userId, passageId);
      return { data: result };
    } catch (err) {
      if (err instanceof PassageNotFoundError) {
        throw new NotFoundException({ code: "NOT_FOUND", message: "Failed to complete passage" });
      }
      logger.error("Failed to complete passage", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to complete passage",
      });
    }
  }

  // ── Bookmark Handlers ──────────────────────────────────────────────────

  /**
   * GET /v1/readers/bookmarks
   * List bookmarked passage IDs. Returns { bookmarks: string[] }. requireAuth.
   */
  @Get("bookmarks")
  @UseGuards(RequireAuthGuard)
  async listBookmarks(@Req() req: Request): Promise<{ data: { bookmarks: string[] } }> {
    const userId = req.userId as string;
    if (!userId) {
      throw new UnauthorizedException({
        code: "AUTH_ERROR",
        message: "Failed to list bookmarks",
      });
    }

    try {
      const bookmarks = await this.readersService.listBookmarks(userId);
      return { data: { bookmarks } };
    } catch (err) {
      logger.error("Failed to list bookmarks", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to list bookmarks",
      });
    }
  }

  /**
   * POST /v1/readers/bookmarks
   * Add a bookmark. Body: { passageId }. Returns { passageId }. requireAuth.
   * `@HttpCode(201)` mirrors the Express `res.status(201).json(...)`.
   */
  @Post("bookmarks")
  @HttpCode(201)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async addBookmark(
    @Body() body: { passageId?: unknown },
    @Req() req: Request,
  ): Promise<{ data: { passageId: string } }> {
    const userId = req.userId as string;
    if (!userId) {
      throw new UnauthorizedException({
        code: "AUTH_ERROR",
        message: "Failed to add bookmark",
      });
    }
    const { passageId } = body ?? {};
    if (!passageId || typeof passageId !== "string") {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to add bookmark",
      });
    }

    try {
      const result = await this.readersService.addBookmark(userId, passageId);
      return { data: result };
    } catch (err) {
      if (err instanceof PassageNotFoundError) {
        throw new NotFoundException({ code: "NOT_FOUND", message: "Failed to add bookmark" });
      }
      logger.error("Failed to add bookmark", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to add bookmark",
      });
    }
  }

  /**
   * DELETE /v1/readers/bookmarks/by-passage/:passageId
   * Remove a bookmark by passage ID (idempotent). requireAuth.
   * `@HttpCode(204)` + empty body mirrors the Express `res.status(204).send()`.
   */
  @Delete("bookmarks/by-passage/:passageId")
  @HttpCode(204)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async deleteBookmarkByPassage(@Req() req: Request): Promise<void> {
    const userId = req.userId as string;
    if (!userId) {
      throw new UnauthorizedException({
        code: "AUTH_ERROR",
        message: "Failed to remove bookmark",
      });
    }
    const passageId = String(req.params.passageId);
    if (!passageId) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to remove bookmark",
      });
    }

    try {
      await this.readersService.removeBookmarkByPassage(userId, passageId);
    } catch (err) {
      if (err instanceof PassageNotFoundError) {
        throw new NotFoundException({ code: "NOT_FOUND", message: "Failed to remove bookmark" });
      }
      logger.error("Failed to remove bookmark", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to remove bookmark",
      });
    }
  }

  /**
   * GET /v1/readers/bookmarks/by-passage/:passageId
   * Check if a single passage is bookmarked. Returns { isBookmarked: boolean }.
   * requireAuth.
   */
  @Get("bookmarks/by-passage/:passageId")
  @UseGuards(RequireAuthGuard)
  async checkBookmarkByPassage(@Req() req: Request): Promise<{ data: { isBookmarked: boolean } }> {
    const userId = req.userId as string;
    if (!userId) {
      throw new UnauthorizedException({
        code: "AUTH_ERROR",
        message: "Failed to check bookmark",
      });
    }
    const passageId = String(req.params.passageId);
    if (!passageId) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to check bookmark",
      });
    }

    try {
      const isBookmarked = await this.readersService.checkBookmarkByPassage(userId, passageId);
      return { data: { isBookmarked } };
    } catch (err) {
      if (err instanceof PassageNotFoundError) {
        throw new NotFoundException({ code: "NOT_FOUND", message: "Failed to check bookmark" });
      }
      logger.error("Failed to check bookmark", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to check bookmark",
      });
    }
  }
}
