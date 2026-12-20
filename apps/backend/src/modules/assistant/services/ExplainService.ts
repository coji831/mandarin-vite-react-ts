/**
 * @file apps/backend/src/modules/assistant/services/ExplainService.ts
 * @description Assistant Explain service (Epic 42 / Story 42-5). Route-agnostic: the HTTP route
 *   (story 42-6) calls `explain` with a validated request and the caller's usage context.
 *
 *   Lookup chain, cheapest first:
 *     1. ExplainCache row (`curated` or `generated`): returned, no gateway, no quota (D8).
 *     2. Retrieval gate: no high-confidence exact hit with candidates returns `candidates`
 *        (no generation); no hit and no candidates returns `empty` (no vendor call).
 *     3. Shared content row with a stored reference explanation (`db`): returned, no quota.
 *     4. Generation through `IAIGateway` task `explain` on a miss only. `IAIQuota.consume` runs
 *        before the vendor call; a refusal throws the 429 quota error. The output is capped at
 *        512 tokens (D7) and cut at a sentence boundary when the budget is reached.
 *        An empty body or a gateway failure throws `ExplainGenerationError` and writes no row.
 */

import type { IAIQuota } from "@mandarin/shared-types";
import type { ExplainCandidate, ExplainRequest, ExplainResponse } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { currentRequestId } from "../../../shared/observability/request-context.js";
import {
  resolvePrompt,
  toQuotaHttpException,
  type AIUsageContext,
  type IAIGateway,
} from "../../ai/index.js";
import type { ExplainPromptOutput } from "../../../prompts/explain/v1.js";
import type { RetrievalHit, RetrievalQuery, Retriever } from "../../retrieval/index.js";
import {
  ExplainGenerationError,
  type ExplainCacheStore,
  type ExplainSubjectSource,
} from "../types/explain.js";

const logger = createLogger("ExplainService");

/** Output budget per explain generation (D7). */
export const EXPLAIN_MAX_OUTPUT_TOKENS = 512;

/** Candidates requested from the retriever for one explain lookup. */
const EXPLAIN_RETRIEVAL_LIMIT = 5;

/** Characters that end a sentence, used to cut an over-budget body. */
const SENTENCE_END_CHARACTERS = new Set(["。", "！", "？", ".", "!", "?"]);

export interface ExplainServiceDeps {
  retriever: Retriever;
  cache: ExplainCacheStore;
  subjects: ExplainSubjectSource;
  gateway: IAIGateway;
  quota: IAIQuota;
}

/**
 * Cut an over-budget body at its last sentence boundary. A body under budget is returned whole
 * with `truncated: false`. A body at or over budget with no boundary is returned whole with
 * `truncated: true`.
 */
export function fitExplainToBudget(
  body: string,
  outputTokens: number,
): { body: string; truncated: boolean } {
  const trimmed = body.trim();
  if (outputTokens < EXPLAIN_MAX_OUTPUT_TOKENS) {
    return { body: trimmed, truncated: false };
  }
  for (let index = trimmed.length - 1; index >= 0; index -= 1) {
    if (SENTENCE_END_CHARACTERS.has(trimmed[index])) {
      return { body: trimmed.slice(0, index + 1), truncated: true };
    }
  }
  return { body: trimmed, truncated: true };
}

function queryKindFor(kind: string): RetrievalQuery["kind"] {
  return kind === "word" || kind === "grammar" ? kind : "any";
}

function toCandidate(hit: RetrievalHit): ExplainCandidate {
  return {
    contentId: hit.contentId,
    kind: hit.kind,
    score: hit.score,
    matchedBy: hit.matchedBy,
  };
}

export class ExplainService {
  constructor(private readonly deps: ExplainServiceDeps) {}

  async explain(request: ExplainRequest, actor: AIUsageContext): Promise<ExplainResponse> {
    const key = { contentId: request.contentId, kind: request.kind, level: request.level };

    const stored = await this.deps.cache.findByKey(key);
    if (stored !== null) {
      return {
        status: "ok",
        source: stored.source === "curated" ? "curated" : "cache",
        body: stored.body,
        truncated: stored.truncated,
        explainId: stored.id,
      };
    }

    const retrieval = await this.deps.retriever.retrieve({
      text: request.contentId,
      kind: queryKindFor(request.kind),
      scope: {},
      limit: EXPLAIN_RETRIEVAL_LIMIT,
    });
    const topHit = retrieval.hits[0];
    const exactHighConfidence =
      retrieval.confidence === "high" &&
      topHit !== undefined &&
      topHit.contentId === request.contentId;
    if (!exactHighConfidence) {
      const candidates = [...retrieval.hits, ...retrieval.candidates];
      if (candidates.length === 0) {
        return { status: "empty" };
      }
      return { status: "candidates", candidates: candidates.map(toCandidate) };
    }

    const subject = await this.deps.subjects.findSubject(request.contentId, request.kind);
    if (subject === null) {
      return { status: "empty" };
    }
    if (subject.referenceExplanation !== null && subject.referenceExplanation.trim() !== "") {
      return { status: "ok", source: "db", body: subject.referenceExplanation.trim() };
    }

    const decision = await this.deps.quota.consume({
      feature: "explain",
      userId: actor.userId ?? null,
      guestKey: actor.guestKey ?? null,
      idempotencyKey: actor.idempotencyKey ?? null,
    });
    if (!decision.allowed) {
      throw toQuotaHttpException(decision);
    }

    const prompt = resolvePrompt("explain", {
      subjectText: subject.subjectText,
      referenceExplanation: subject.referenceExplanation,
    });
    const result = await this.deps.gateway.generate<ExplainPromptOutput>({
      task: "explain",
      prompt,
      context: {
        surface: "explain",
        userId: actor.userId ?? null,
        guestKey: actor.guestKey ?? null,
        idempotencyKey: actor.idempotencyKey ?? null,
        requestId: currentRequestId() ?? null,
      },
      maxTokens: EXPLAIN_MAX_OUTPUT_TOKENS,
    });

    if (!result.ok || result.data === null) {
      throw new ExplainGenerationError(`gateway ${result.errorCode ?? "failed"}`);
    }
    const rawBody = result.data.body.trim();
    if (rawBody === "") {
      throw new ExplainGenerationError("empty model body");
    }

    const fitted = fitExplainToBudget(rawBody, result.usage.outputTokens);
    const persisted = await this.deps.cache.insertGenerated({
      contentId: request.contentId,
      kind: request.kind,
      level: request.level,
      body: fitted.body,
      truncated: fitted.truncated,
    });
    logger.info("Generated explain body", {
      kind: request.kind,
      truncated: fitted.truncated,
      source: persisted.source,
    });

    return {
      status: "ok",
      source: persisted.source === "curated" ? "curated" : "generated",
      body: persisted.body,
      truncated: persisted.truncated,
      explainId: persisted.id,
    };
  }
}

export function createExplainService(deps: ExplainServiceDeps): ExplainService {
  return new ExplainService(deps);
}
