/**
 * @file apps/backend/src/modules/assistant/__tests__/GenerateContentService.c17-judge.test.ts
 * @description Integration tests for the C17 judge sample on the Made-for-You success path (Epic 44 / Story 44-06).
 *   The real `GenerateContentService`, `ContentGuardian` and `C17JudgeService` run; the learner and judge gateway
 *   calls, the quota and the counter are fakes. Covers: a sampled set is judged after the single learner charge; a
 *   judge throw never changes or fails the learner response; an unsampled set is never judged; and the judge never
 *   consumes `IAIQuota`.
 */
import { describe, it, expect, beforeEach } from "vitest";
import type {
  AIQuotaConsumeRequest,
  AIQuotaDecision,
  AIQuotaState,
  GenerateContentRequest,
  IAIQuota,
} from "@mandarin/shared-types";
import type {
  AIGenerateRequest,
  AIGenerateResult,
  IAIGateway,
} from "../../ai/gateway/ai-gateway.types.js";
import type { AIUsageContext } from "../../ai/types/ai-usage.js";
import type { C17JudgePromptOutput, MadeForYouPromptOutput } from "../../../prompts/index.js";
import { ContentGuardian } from "../types/guardian.js";
import type { ConversationOwner } from "../types/conversation-memory.js";
import type { C17JudgeLogRecord } from "../types/c17-judge.js";
import { ContentQuotaExhaustedError } from "../types/generate-content.js";
import { GenerateContentService } from "../services/GenerateContentService.js";
import { C17JudgeService } from "../services/C17JudgeService.js";

const STUDIED_KEYS: ReadonlySet<string> = new Set([
  "word:w-hello",
  "word:w-love",
  "grammar:gr_0001",
]);
const WORD_IDS: ReadonlySet<string> = new Set(["w-hello", "w-love"]);
const GRAMMAR_IDS: ReadonlySet<string> = new Set(["gr_0001"]);
/** The `simplified` form of each stored word, which sets the characters a studied item text may use. */
const WORD_SIMPLIFIED: Readonly<Record<string, string>> = {
  "w-hello": "你好",
  "w-love": "爱我",
  "w-unseen": "猫",
};
const REQUEST: GenerateContentRequest = { kind: "made_for_you", targetCount: 2 };
const USER_ACTOR: AIUsageContext = { userId: "user-1", guestKey: null, idempotencyKey: "req-1" };
const RESET_AT = "2026-12-22T00:00:00.000Z";
const SAMPLED_ID = "cid-0009";
const UNSAMPLED_ID = "cid-0001";

const PASSING_ITEMS: MadeForYouPromptOutput["items"] = [
  { kind: "word", contentId: "w-hello", text: "你好" },
  { kind: "word", contentId: "w-love", text: "我爱你" },
];

type CallLog = string[];

function learnerGeneration(): AIGenerateResult<MadeForYouPromptOutput> {
  return {
    ok: true,
    data: { items: PASSING_ITEMS },
    fallbackText: null,
    fallback: false,
    provider: "gemini",
    model: "fake-model",
    usage: { inputTokens: 10, outputTokens: 20 },
    latencyMs: 1,
    schemaValid: true,
    attempts: 1,
    log: { id: "log-learner", createdAt: "2026-12-21T00:00:00.000Z" },
  };
}

function judgeGeneration(
  verdict: C17JudgePromptOutput["verdict"],
): AIGenerateResult<C17JudgePromptOutput> {
  return {
    ...learnerGeneration(),
    data: { verdict },
    log: { id: "log-judge", createdAt: "2026-12-21T00:00:00.000Z" },
  };
}

/** Routes by task: made_for_you returns the learner result; c17_judge returns the judge behaviour. */
class RouterGateway implements IAIGateway {
  readonly requests: AIGenerateRequest<unknown>[] = [];
  judgeBehaviour: () => Promise<AIGenerateResult<C17JudgePromptOutput>> = async () =>
    judgeGeneration("acceptable");

  constructor(private readonly log: CallLog) {}

  async generate<T>(request: AIGenerateRequest<T>): Promise<AIGenerateResult<T>> {
    this.requests.push(request);
    if (request.task === "c17_judge") {
      this.log.push("judge");
      return (await this.judgeBehaviour()) as unknown as AIGenerateResult<T>;
    }
    this.log.push("generate");
    return learnerGeneration() as unknown as AIGenerateResult<T>;
  }
}

class FakeQuota implements IAIQuota {
  readonly consumeRequests: AIQuotaConsumeRequest[] = [];

  constructor(private readonly log: CallLog) {}

  async state(): Promise<AIQuotaState> {
    this.log.push("state");
    return {
      feature: "made_for_you",
      used: { calls: 0, inputTokens: null, outputTokens: null },
      limits: { calls: 1, inputTokens: null, outputTokens: null },
      breaker: { active: false, until: null },
    };
  }

  async consume(request: AIQuotaConsumeRequest): Promise<AIQuotaDecision> {
    this.log.push("consume");
    this.consumeRequests.push(request);
    return {
      allowed: true,
      reason: "ok",
      feature: "made_for_you",
      limit: 1,
      remaining: 0,
      resetAt: RESET_AT,
    };
  }
}

class FakeStudiedSet {
  async load(owner: ConversationOwner): Promise<ReadonlySet<string>> {
    void owner;
    return STUDIED_KEYS;
  }
}

describe("GenerateContentService with the C17 judge sample (Story 44-06)", () => {
  let log: CallLog;
  let gateway: RouterGateway;
  let quota: FakeQuota;
  let judgeRecords: C17JudgeLogRecord[];
  let pending: Promise<void>[];
  let nextContentId: string;

  function buildService(): GenerateContentService {
    const judge = new C17JudgeService({
      gateway,
      counter: { incrementString: async () => 1 },
      dailyCallCap: 50,
      now: () => new Date("2026-12-21T12:00:00.000Z"),
      scheduler: (task) => {
        pending.push(task());
      },
      emit: (record) => judgeRecords.push(record),
    });
    return new GenerateContentService({
      studiedSet: new FakeStudiedSet(),
      words: {
        findWordById: async (id) => (WORD_IDS.has(id) ? { id } : null),
        findWordsByIds: async (ids) =>
          ids.flatMap((id) => (id in WORD_SIMPLIFIED ? [{ simplified: WORD_SIMPLIFIED[id] }] : [])),
      },
      grammar: { findPatternById: async (id) => (GRAMMAR_IDS.has(id) ? { content_id: id } : null) },
      guardian: new ContentGuardian(),
      gateway,
      quota,
      newContentId: () => nextContentId,
      judge,
    });
  }

  beforeEach(() => {
    log = [];
    gateway = new RouterGateway(log);
    quota = new FakeQuota(log);
    judgeRecords = [];
    pending = [];
    nextContentId = SAMPLED_ID;
  });

  it("judges a sampled set after the one learner charge and writes one record", async () => {
    const service = buildService();

    const response = await service.generate(REQUEST, USER_ACTOR);
    await Promise.all(pending);

    expect(response.content.contentId).toBe(SAMPLED_ID);
    expect(response.content.sanitized).toBe(true);
    expect(log).toEqual(["state", "generate", "consume", "judge"]);
    expect(judgeRecords).toEqual([
      {
        event: "c17_judge",
        contentId: SAMPLED_ID,
        verdict: "acceptable",
        agreement: true,
        sampled: true,
        capDecision: "allowed",
      },
    ]);
  });

  it("returns the learner response unchanged when the judge throws", async () => {
    gateway.judgeBehaviour = async () => {
      throw new Error("judge gateway down");
    };
    const service = buildService();

    const response = await service.generate(REQUEST, USER_ACTOR);
    await expect(Promise.all(pending)).resolves.toBeDefined();

    expect(response.content.items).toEqual(PASSING_ITEMS);
    expect(response.quotaRemaining).toBe(0);
    expect(response.resetAt).toBe(RESET_AT);
    expect(judgeRecords[0]).toMatchObject({
      verdict: null,
      agreement: null,
      capDecision: "allowed",
    });
  });

  it("never judges an unsampled set", async () => {
    nextContentId = UNSAMPLED_ID;
    const service = buildService();

    const response = await service.generate(REQUEST, USER_ACTOR);
    await Promise.all(pending);

    expect(response.content.contentId).toBe(UNSAMPLED_ID);
    expect(pending).toHaveLength(0);
    expect(gateway.requests.filter((request) => request.task === "c17_judge")).toHaveLength(0);
    expect(judgeRecords).toHaveLength(0);
  });

  it("never consumes IAIQuota for the judge: only the learner charge is consumed", async () => {
    const service = buildService();

    await service.generate(REQUEST, USER_ACTOR);
    await Promise.all(pending);

    expect(quota.consumeRequests).toHaveLength(1);
    expect(quota.consumeRequests[0]).toEqual({
      feature: "made_for_you",
      userId: "user-1",
      guestKey: null,
    });
  });

  it("does not judge a set whose charge was refused", async () => {
    let submitted = 0;
    const refusingQuota: IAIQuota = {
      state: async () => ({
        feature: "made_for_you",
        used: { calls: 0, inputTokens: null, outputTokens: null },
        limits: { calls: 1, inputTokens: null, outputTokens: null },
        breaker: { active: false, until: null },
      }),
      consume: async () => ({
        allowed: false,
        reason: "user_budget_exhausted",
        feature: "made_for_you",
        limit: 1,
        remaining: 0,
        resetAt: RESET_AT,
      }),
    };
    const service = new GenerateContentService({
      studiedSet: new FakeStudiedSet(),
      words: {
        findWordById: async (id) => (WORD_IDS.has(id) ? { id } : null),
        findWordsByIds: async (ids) =>
          ids.flatMap((id) => (id in WORD_SIMPLIFIED ? [{ simplified: WORD_SIMPLIFIED[id] }] : [])),
      },
      grammar: { findPatternById: async (id) => (GRAMMAR_IDS.has(id) ? { content_id: id } : null) },
      guardian: new ContentGuardian(),
      gateway,
      quota: refusingQuota,
      newContentId: () => SAMPLED_ID,
      judge: {
        submit: () => {
          submitted += 1;
        },
      },
    });

    await expect(service.generate(REQUEST, USER_ACTOR)).rejects.toBeInstanceOf(
      ContentQuotaExhaustedError,
    );
    expect(submitted).toBe(0);
  });
});
