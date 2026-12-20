/**
 * @file apps/backend/src/modules/assistant/__tests__/ExplainService.test.ts
 * @description ExplainService branch coverage with in-memory fakes (Epic 42 / Story 42-5):
 *   cache hit, curated hit, db hit, miss and generate, quota exhausted, empty body, gateway
 *   error, low-confidence candidates, empty, guest path, truncation and the concurrent-write race.
 */
import { describe, it, expect, beforeEach } from "vitest";
import type {
  AIQuotaConsumeRequest,
  AIQuotaDecision,
  AIQuotaState,
  IAIQuota,
} from "@mandarin/shared-types";
import type { ExplainRequest } from "@mandarin/shared-types";
import type {
  AIGenerateRequest,
  AIGenerateResult,
  IAIGateway,
} from "../../ai/gateway/ai-gateway.types.js";
import type { AICallLogHandle, AIOutcomePatch } from "../../ai/index.js";
import type { RetrievalQuery, RetrievalResult, Retriever } from "../../retrieval/index.js";
import {
  ExplainGenerationError,
  type ExplainCacheKey,
  type ExplainCacheRow,
  type ExplainCacheStore,
  type ExplainOutcomeRecorder,
  type ExplainSubject,
  type ExplainSubjectSource,
  type NewGeneratedExplainRow,
} from "../types/explain.js";
import {
  ExplainService,
  EXPLAIN_MAX_OUTPUT_TOKENS,
  fitExplainToBudget,
  hasQuotaHeadroom,
} from "../services/ExplainService.js";

const WORD_ID = "w_00001";
const REQUEST: ExplainRequest = { contentId: WORD_ID, kind: "word", level: 1 };
const ACTOR = { userId: "user-1", guestKey: null, idempotencyKey: "req-1" };
const GUEST_ACTOR = { userId: null, guestKey: "guest-hash", idempotencyKey: "req-2" };

class InMemoryExplainCache implements ExplainCacheStore {
  readonly rows = new Map<string, ExplainCacheRow>();
  /** When set, `insertGenerated` stores this row first, simulating a concurrent curated write. */
  raceWinner: ExplainCacheRow | null = null;
  inserts: NewGeneratedExplainRow[] = [];

  private static keyOf(key: ExplainCacheKey): string {
    return `${key.contentId}|${key.kind}|${key.level}`;
  }

  seed(row: ExplainCacheRow): void {
    this.rows.set(InMemoryExplainCache.keyOf(row), row);
  }

  async findByKey(key: ExplainCacheKey): Promise<ExplainCacheRow | null> {
    return this.rows.get(InMemoryExplainCache.keyOf(key)) ?? null;
  }

  async insertGenerated(row: NewGeneratedExplainRow): Promise<ExplainCacheRow> {
    this.inserts.push(row);
    const key = InMemoryExplainCache.keyOf(row);
    if (this.raceWinner !== null) {
      this.rows.set(key, this.raceWinner);
      return this.raceWinner;
    }
    const stored: ExplainCacheRow = {
      id: `row-${this.inserts.length}`,
      contentId: row.contentId,
      kind: row.kind,
      level: row.level,
      body: row.body,
      source: "generated",
      truncated: row.truncated,
    };
    this.rows.set(key, stored);
    return stored;
  }
}

class FakeSubjects implements ExplainSubjectSource {
  subject: ExplainSubject | null = {
    subjectText: "好 | hǎo | good",
    referenceExplanation: null,
  };
  calls = 0;

  async findSubject(): Promise<ExplainSubject | null> {
    this.calls += 1;
    return this.subject;
  }
}

class FakeRetriever implements Retriever {
  result: RetrievalResult = { hits: [], confidence: "none", candidates: [] };
  queries: RetrievalQuery[] = [];

  async retrieve(query: RetrievalQuery): Promise<RetrievalResult> {
    this.queries.push(query);
    return this.result;
  }
}

const EXACT_HIT: RetrievalResult = {
  hits: [{ contentId: WORD_ID, kind: "word", score: 1, matchedBy: "content_id" }],
  confidence: "high",
  candidates: [],
};

class FakeGateway implements IAIGateway {
  requests: AIGenerateRequest<unknown>[] = [];
  result: { ok: boolean; body: string | null; outputTokens: number; errorCode?: "timeout" } = {
    ok: true,
    body: "A common word meaning good.",
    outputTokens: 20,
  };

  async generate<T>(request: AIGenerateRequest<T>): Promise<AIGenerateResult<T>> {
    this.requests.push(request as AIGenerateRequest<unknown>);
    const data = this.result.ok && this.result.body !== null ? { body: this.result.body } : null;
    return {
      ok: this.result.ok,
      data: data as unknown as T | null,
      fallbackText: null,
      fallback: !this.result.ok,
      provider: this.result.ok ? "gemini" : "deterministic",
      model: "gemini-test",
      usage: { inputTokens: 10, outputTokens: this.result.outputTokens },
      latencyMs: 1,
      schemaValid: this.result.ok,
      attempts: 1,
      errorCode: this.result.errorCode,
      log: { id: "log-1", createdAt: "2026-12-20T00:00:00.000Z" },
    };
  }
}

const OPEN_STATE: AIQuotaState = {
  feature: "explain",
  used: { calls: 1, inputTokens: null, outputTokens: null },
  limits: { calls: 5, inputTokens: null, outputTokens: null },
  breaker: { active: false, until: null },
};

class FakeQuota implements IAIQuota {
  decision: AIQuotaDecision = {
    allowed: true,
    reason: "ok",
    feature: "explain",
    limit: null,
    remaining: 4,
    resetAt: "2026-12-21T00:00:00.000Z",
  };
  stateValue: AIQuotaState = OPEN_STATE;
  consumes: AIQuotaConsumeRequest[] = [];
  stateQueries: Array<Pick<AIQuotaConsumeRequest, "feature" | "userId" | "guestKey">> = [];

  async consume(request: AIQuotaConsumeRequest): Promise<AIQuotaDecision> {
    this.consumes.push(request);
    return this.decision;
  }

  async state(
    query: Pick<AIQuotaConsumeRequest, "feature" | "userId" | "guestKey">,
  ): Promise<AIQuotaState> {
    this.stateQueries.push(query);
    return this.stateValue;
  }
}

class FakeOutcomes implements ExplainOutcomeRecorder {
  recorded: Array<{ handle: AICallLogHandle; patch: AIOutcomePatch }> = [];

  async recordOutcome(handle: AICallLogHandle, patch: AIOutcomePatch): Promise<void> {
    this.recorded.push({ handle, patch });
  }
}

describe("ExplainService", () => {
  let cache: InMemoryExplainCache;
  let subjects: FakeSubjects;
  let retriever: FakeRetriever;
  let gateway: FakeGateway;
  let quota: FakeQuota;
  let outcomes: FakeOutcomes;
  let service: ExplainService;

  beforeEach(() => {
    cache = new InMemoryExplainCache();
    subjects = new FakeSubjects();
    retriever = new FakeRetriever();
    gateway = new FakeGateway();
    quota = new FakeQuota();
    outcomes = new FakeOutcomes();
    retriever.result = EXACT_HIT;
    service = new ExplainService({ retriever, cache, subjects, gateway, quota, outcomes });
  });

  it("returns a cache row with no retrieval, gateway or quota call", async () => {
    cache.seed({
      id: "row-cache",
      contentId: WORD_ID,
      kind: "word",
      level: 1,
      body: "Stored body.",
      source: "generated",
      truncated: true,
    });

    const response = await service.explain(REQUEST, ACTOR);

    expect(response).toEqual({
      status: "ok",
      source: "cache",
      body: "Stored body.",
      truncated: true,
      explainId: "row-cache",
    });
    expect(retriever.queries).toHaveLength(0);
    expect(gateway.requests).toHaveLength(0);
    expect(quota.consumes).toHaveLength(0);
  });

  it("serves a guest from the cache with no retrieval, gateway or quota call", async () => {
    cache.seed({
      id: "row-guest-cache",
      contentId: WORD_ID,
      kind: "word",
      level: 1,
      body: "Guest-readable body.",
      source: "generated",
      truncated: false,
    });

    const response = await service.explain(REQUEST, GUEST_ACTOR);

    expect(response).toEqual({
      status: "ok",
      source: "cache",
      body: "Guest-readable body.",
      truncated: false,
      explainId: "row-guest-cache",
    });
    expect(retriever.queries).toHaveLength(0);
    expect(gateway.requests).toHaveLength(0);
    expect(quota.consumes).toHaveLength(0);
  });

  it("serves a guest a shared db explanation with no gateway or quota call", async () => {
    retriever.result = {
      hits: [{ contentId: "gr_0001", kind: "grammar", score: 1, matchedBy: "content_id" }],
      confidence: "high",
      candidates: [],
    };
    subjects.subject = { subjectText: "把 | structure", referenceExplanation: "Shared rule." };

    const response = await service.explain(
      { contentId: "gr_0001", kind: "grammar", level: 2 },
      GUEST_ACTOR,
    );

    expect(response).toEqual({ status: "ok", source: "db", body: "Shared rule." });
    expect(gateway.requests).toHaveLength(0);
    expect(quota.consumes).toHaveLength(0);
  });

  it("returns a curated row as source curated with no gateway or quota call", async () => {
    cache.seed({
      id: "row-curated",
      contentId: WORD_ID,
      kind: "word",
      level: 1,
      body: "Curated body.",
      source: "curated",
      truncated: false,
    });

    const response = await service.explain(REQUEST, ACTOR);

    expect(response).toEqual({
      status: "ok",
      source: "curated",
      body: "Curated body.",
      truncated: false,
      explainId: "row-curated",
    });
    expect(gateway.requests).toHaveLength(0);
    expect(quota.consumes).toHaveLength(0);
  });

  it("returns a shared db explanation with no gateway or quota call", async () => {
    retriever.result = {
      hits: [{ contentId: "gr_0001", kind: "grammar", score: 1, matchedBy: "content_id" }],
      confidence: "high",
      candidates: [],
    };
    subjects.subject = {
      subjectText: "把 | structure",
      referenceExplanation: "  Stored grammar rule.  ",
    };

    const response = await service.explain(
      { contentId: "gr_0001", kind: "grammar", level: 2 },
      ACTOR,
    );

    expect(response).toEqual({ status: "ok", source: "db", body: "Stored grammar rule." });
    expect(gateway.requests).toHaveLength(0);
    expect(quota.consumes).toHaveLength(0);
  });

  it("generates on a miss: checks headroom, calls the vendor, consumes on success and persists the row", async () => {
    const order: string[] = [];
    quota.state = async (query) => {
      order.push("state");
      quota.stateQueries.push(query);
      return quota.stateValue;
    };
    quota.consume = async (request) => {
      order.push("quota");
      quota.consumes.push(request);
      return quota.decision;
    };
    gateway.generate = async <T>(request: AIGenerateRequest<T>) => {
      order.push("gateway");
      gateway.requests.push(request as AIGenerateRequest<unknown>);
      return {
        ok: true,
        data: { body: "Generated body." } as unknown as T,
        fallbackText: null,
        fallback: false,
        provider: "gemini",
        model: "gemini-test",
        usage: { inputTokens: 10, outputTokens: 20 },
        latencyMs: 1,
        schemaValid: true,
        attempts: 1,
        log: { id: "log-1", createdAt: "2026-12-20T00:00:00.000Z" },
      };
    };

    const response = await service.explain(REQUEST, ACTOR);

    expect(order).toEqual(["state", "gateway", "quota"]);
    expect(quota.stateQueries[0]).toMatchObject({ feature: "explain", userId: "user-1" });
    expect(quota.consumes[0]).toMatchObject({ feature: "explain", userId: "user-1" });
    expect(outcomes.recorded).toEqual([
      {
        handle: { id: "log-1", createdAt: "2026-12-20T00:00:00.000Z" },
        patch: { outcome: "accepted", retrievalHit: true, lowConfidence: false, redirect: false },
      },
    ]);
    expect(gateway.requests[0]).toMatchObject({
      task: "explain",
      maxTokens: 512,
      context: { surface: "explain", userId: "user-1" },
    });
    expect(gateway.requests[0].prompt.text).toContain("HSK level: 1");
    expect(cache.inserts).toEqual([
      { contentId: WORD_ID, kind: "word", level: 1, body: "Generated body.", truncated: false },
    ]);
    expect(response).toEqual({
      status: "ok",
      source: "generated",
      body: "Generated body.",
      truncated: false,
      explainId: "row-1",
    });
  });

  it("generates for a guest under the guest quota key and writes no user identity", async () => {
    await service.explain(REQUEST, GUEST_ACTOR);

    expect(quota.consumes[0]).toMatchObject({ feature: "explain", guestKey: "guest-hash" });
    expect(quota.consumes[0].userId).toBeNull();
    expect(gateway.requests[0].context).toMatchObject({
      surface: "explain",
      guestKey: "guest-hash",
    });
  });

  it("answers quota_exhausted with no vendor call when headroom is gone", async () => {
    quota.stateValue = {
      ...OPEN_STATE,
      used: { calls: 5, inputTokens: null, outputTokens: null },
    };

    const response = await service.explain(REQUEST, GUEST_ACTOR);

    expect(response).toEqual({ status: "quota_exhausted" });
    expect(quota.stateQueries[0]).toMatchObject({ feature: "explain", guestKey: "guest-hash" });
    expect(gateway.requests).toHaveLength(0);
    expect(quota.consumes).toHaveLength(0);
    expect(cache.inserts).toHaveLength(0);
    expect(outcomes.recorded).toHaveLength(0);
  });

  it("answers quota_exhausted with no vendor call when the breaker is active", async () => {
    quota.stateValue = {
      ...OPEN_STATE,
      breaker: { active: true, until: "2026-12-21T00:00:00.000Z" },
    };

    const response = await service.explain(REQUEST, ACTOR);

    expect(response).toEqual({ status: "quota_exhausted" });
    expect(gateway.requests).toHaveLength(0);
  });

  it("answers quota_exhausted with no row and no outcome when consume refuses after a usable body", async () => {
    quota.decision = {
      allowed: false,
      reason: "guest_quota_exhausted",
      feature: "explain",
      limit: 5,
      remaining: 0,
      resetAt: "2026-12-21T00:00:00.000Z",
      retryAfterSeconds: 3600,
    };

    const response = await service.explain(REQUEST, GUEST_ACTOR);

    expect(response).toEqual({ status: "quota_exhausted" });
    expect(gateway.requests).toHaveLength(1);
    expect(quota.consumes).toHaveLength(1);
    expect(cache.inserts).toHaveLength(0);
    expect(outcomes.recorded).toHaveLength(0);
  });

  it("consumes nothing and writes no row when the gateway fails", async () => {
    gateway.result = { ok: false, body: null, outputTokens: 0, errorCode: "timeout" };

    await expect(service.explain(REQUEST, ACTOR)).rejects.toBeInstanceOf(ExplainGenerationError);

    expect(gateway.requests).toHaveLength(1);
    expect(quota.consumes).toHaveLength(0);
    expect(cache.inserts).toHaveLength(0);
    expect(outcomes.recorded).toHaveLength(0);
  });

  it("consumes nothing and writes no row when the model body is empty", async () => {
    gateway.result = { ok: true, body: "   ", outputTokens: 5 };

    await expect(service.explain(REQUEST, ACTOR)).rejects.toBeInstanceOf(ExplainGenerationError);

    expect(quota.consumes).toHaveLength(0);
    expect(cache.inserts).toHaveLength(0);
    expect(outcomes.recorded).toHaveLength(0);
  });

  describe("hasQuotaHeadroom", () => {
    it("has headroom when no dimension is at its cap and the breaker is open", () => {
      expect(hasQuotaHeadroom(OPEN_STATE)).toBe(true);
    });

    it("has headroom when a dimension has no recorded use or no cap", () => {
      expect(
        hasQuotaHeadroom({
          ...OPEN_STATE,
          used: { calls: null, inputTokens: 900, outputTokens: null },
          limits: { calls: 5, inputTokens: null, outputTokens: 10 },
        }),
      ).toBe(true);
    });

    it("has no headroom when a calls cap is reached", () => {
      expect(
        hasQuotaHeadroom({
          ...OPEN_STATE,
          used: { calls: 5, inputTokens: null, outputTokens: null },
        }),
      ).toBe(false);
    });

    it("has no headroom when a token cap is exceeded", () => {
      expect(
        hasQuotaHeadroom({
          feature: "explain",
          used: { calls: null, inputTokens: 1001, outputTokens: null },
          limits: { calls: null, inputTokens: 1000, outputTokens: null },
          breaker: { active: false, until: null },
        }),
      ).toBe(false);
    });

    it("has no headroom when the breaker is active", () => {
      expect(hasQuotaHeadroom({ ...OPEN_STATE, breaker: { active: true, until: null } })).toBe(
        false,
      );
    });
  });

  it("rejects an empty model body with no cache write", async () => {
    gateway.result = { ok: true, body: "   ", outputTokens: 5 };

    await expect(service.explain(REQUEST, ACTOR)).rejects.toBeInstanceOf(ExplainGenerationError);
    expect(cache.inserts).toHaveLength(0);
  });

  it("rejects a gateway failure with no cache write", async () => {
    gateway.result = { ok: false, body: null, outputTokens: 0, errorCode: "timeout" };

    const error = await service.explain(REQUEST, ACTOR).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ExplainGenerationError);
    expect((error as ExplainGenerationError).reason).toBe("gateway timeout");
    expect(cache.inserts).toHaveLength(0);
  });

  it("returns candidates for low confidence with no generation or quota call", async () => {
    retriever.result = {
      hits: [],
      confidence: "low",
      candidates: [{ contentId: "w_00002", kind: "word", score: 0.4, matchedBy: "bm25" }],
    };

    const response = await service.explain(REQUEST, ACTOR);

    expect(response).toEqual({
      status: "candidates",
      candidates: [{ contentId: "w_00002", kind: "word", score: 0.4, matchedBy: "bm25" }],
    });
    expect(subjects.calls).toBe(0);
    expect(gateway.requests).toHaveLength(0);
    expect(quota.consumes).toHaveLength(0);
  });

  it("returns candidates when the top hit is not the requested item", async () => {
    retriever.result = {
      hits: [{ contentId: "w_00009", kind: "word", score: 1, matchedBy: "content_id" }],
      confidence: "high",
      candidates: [],
    };

    const response = await service.explain(REQUEST, ACTOR);

    expect(response.status).toBe("candidates");
    expect(gateway.requests).toHaveLength(0);
  });

  it("returns empty with no vendor call when retrieval finds nothing", async () => {
    retriever.result = { hits: [], confidence: "none", candidates: [] };

    const response = await service.explain(REQUEST, ACTOR);

    expect(response).toEqual({ status: "empty" });
    expect(gateway.requests).toHaveLength(0);
    expect(quota.consumes).toHaveLength(0);
  });

  it("returns empty when the exact item has no content row", async () => {
    subjects.subject = null;

    const response = await service.explain(REQUEST, ACTOR);

    expect(response).toEqual({ status: "empty" });
    expect(gateway.requests).toHaveLength(0);
  });

  it("reports the stored row when a concurrent writer won the key", async () => {
    cache.raceWinner = {
      id: "row-race",
      contentId: WORD_ID,
      kind: "word",
      level: 1,
      body: "Curated winner.",
      source: "curated",
      truncated: false,
    };

    const response = await service.explain(REQUEST, ACTOR);

    expect(response).toMatchObject({
      status: "ok",
      source: "curated",
      body: "Curated winner.",
      explainId: "row-race",
    });
  });

  it("marks a body generated at the token budget as truncated at a sentence boundary", async () => {
    gateway.result = {
      ok: true,
      body: "First sentence. Second sentence. Third sentence cut off mid",
      outputTokens: 512,
    };

    const response = await service.explain(REQUEST, ACTOR);

    expect(response).toMatchObject({
      status: "ok",
      body: "First sentence. Second sentence.",
      truncated: true,
    });
    expect(cache.inserts[0]).toMatchObject({
      body: "First sentence. Second sentence.",
      truncated: true,
    });
  });
});

describe("fitExplainToBudget", () => {
  it("returns an under-budget body whole and untruncated", () => {
    expect(fitExplainToBudget("  Short body.  ", 120)).toEqual({
      body: "Short body.",
      truncated: false,
    });
  });

  it("cuts at the last Chinese sentence boundary when over budget", () => {
    expect(fitExplainToBudget("这是一个词。它很常见！还有", 512)).toEqual({
      body: "这是一个词。它很常见！",
      truncated: true,
    });
  });

  it("keeps the whole body and flags truncation when no boundary exists", () => {
    expect(fitExplainToBudget("no boundary here", 512)).toEqual({
      body: "no boundary here",
      truncated: true,
    });
  });

  it("does not flag truncation when an at-budget body already ends on a sentence terminator", () => {
    expect(
      fitExplainToBudget("First sentence. Second sentence.", EXPLAIN_MAX_OUTPUT_TOKENS),
    ).toEqual({ body: "First sentence. Second sentence.", truncated: false });
  });

  it("does not flag truncation for an at-budget body ending on a Chinese terminator", () => {
    expect(fitExplainToBudget("这是一个词。它很常见！", EXPLAIN_MAX_OUTPUT_TOKENS)).toEqual({
      body: "这是一个词。它很常见！",
      truncated: false,
    });
  });

  it("keeps the trailing terminator when an over-budget body is cut at a boundary", () => {
    expect(fitExplainToBudget("Done here. Cut off", EXPLAIN_MAX_OUTPUT_TOKENS)).toEqual({
      body: "Done here.",
      truncated: true,
    });
  });
});
