/**
 * @file apps/backend/src/modules/assistant/__tests__/GenerateContentService.test.ts
 * @description Made-for-You builder tests (Epic 44 / Story 44-03) with in-memory fakes. Covers the cold start and guest
 *   refusals (no model call, no charge), the quota pre-check, the Guardian regeneration path (one retry, then
 *   `content_rejected` with no charge), the single consume after a passing body, and the structured-output spike: a
 *   schema-valid generator response with unknown or non-studied ids is rejected by the Guardian. The real
 *   `ContentGuardian` and `createGuardianContext` run; only the gateway, quota and content stores are fakes.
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
import type { AICallLogHandle } from "../../ai/types/ai-call-log.js";
import type { AIUsageContext } from "../../ai/types/ai-usage.js";
import type { MadeForYouPromptOutput } from "../../../prompts/index.js";
import { ContentGuardian } from "../types/guardian.js";
import {
  ContentGenerationError,
  ContentQuotaExhaustedError,
  ContentRejectedError,
  ContentStudiedSetEmptyError,
  GENERATE_CONTENT_MAX_ATTEMPTS,
} from "../types/generate-content.js";
import type { ConversationOwner } from "../types/conversation-memory.js";
import { GenerateContentService } from "../services/GenerateContentService.js";

const STUDIED_KEYS: ReadonlySet<string> = new Set([
  "word:w-hello",
  "word:w-love",
  "grammar:gr_0001",
]);
const REQUEST: GenerateContentRequest = { kind: "made_for_you", targetCount: 2 };
const USER_ACTOR: AIUsageContext = { userId: "user-1", guestKey: null, idempotencyKey: "req-1" };
const GUEST_ACTOR: AIUsageContext = {
  userId: null,
  guestKey: "guest-hash",
  idempotencyKey: "req-2",
};
const RESET_AT = "2026-12-22T00:00:00.000Z";
/** The pinned refusal instant. Its next UTC midnight is `RESET_AT`, so the derived reset is fixed by the clock. */
const REFUSAL_INSTANT = "2026-12-21T15:30:00.000Z";

/** Word rows the fake content store holds; `w-unseen` exists but is not in the studied set. */
const WORD_IDS: ReadonlySet<string> = new Set(["w-hello", "w-love", "w-unseen"]);
/** The `simplified` form of each stored word, which sets the characters a studied item text may use. */
const WORD_SIMPLIFIED: Readonly<Record<string, string>> = {
  "w-hello": "你好",
  "w-love": "爱我",
  "w-unseen": "猫",
};
const GRAMMAR_IDS: ReadonlySet<string> = new Set(["gr_0001"]);

/** Ordered record of gateway and quota calls, so a test can assert the charge follows the model call. */
type CallLog = Array<"generate" | "state" | "consume">;

class FakeGateway implements IAIGateway {
  readonly requests: Array<Pick<AIGenerateRequest<unknown>, "prompt">> = [];
  readonly results: Array<AIGenerateResult<MadeForYouPromptOutput>> = [];

  constructor(private readonly log: CallLog) {}

  async generate<T>(request: AIGenerateRequest<T>): Promise<AIGenerateResult<T>> {
    this.log.push("generate");
    this.requests.push(request);
    const next = this.results.shift();
    if (next === undefined) {
      throw new Error("Failed to run fake gateway: no queued result");
    }
    return next as AIGenerateResult<T>;
  }
}

class FakeQuota implements IAIQuota {
  stateValue: AIQuotaState = {
    feature: "made_for_you",
    used: { calls: 0, inputTokens: null, outputTokens: null },
    limits: { calls: 1, inputTokens: null, outputTokens: null },
    breaker: { active: false, until: null },
  };
  consumeDecision: AIQuotaDecision = {
    allowed: true,
    reason: "ok",
    feature: "made_for_you",
    limit: 1,
    remaining: 0,
    resetAt: RESET_AT,
  };
  readonly consumeRequests: AIQuotaConsumeRequest[] = [];

  constructor(private readonly log: CallLog) {}

  async state(): Promise<AIQuotaState> {
    this.log.push("state");
    return this.stateValue;
  }

  async consume(request: AIQuotaConsumeRequest): Promise<AIQuotaDecision> {
    this.log.push("consume");
    this.consumeRequests.push(request);
    return this.consumeDecision;
  }
}

class FakeStudiedSet {
  keys: ReadonlySet<string> = STUDIED_KEYS;
  readonly owners: ConversationOwner[] = [];

  async load(owner: ConversationOwner): Promise<ReadonlySet<string>> {
    this.owners.push(owner);
    return this.keys;
  }
}

const LOG_HANDLE: AICallLogHandle = { id: "log-1", createdAt: "2026-12-21T00:00:00.000Z" };

function okGeneration(
  items: MadeForYouPromptOutput["items"],
): AIGenerateResult<MadeForYouPromptOutput> {
  return {
    ok: true,
    data: { items },
    fallbackText: null,
    fallback: false,
    provider: "gemini",
    model: "fake-model",
    usage: { inputTokens: 10, outputTokens: 20 },
    latencyMs: 1,
    schemaValid: true,
    attempts: 1,
    log: LOG_HANDLE,
  };
}

function failedGeneration(): AIGenerateResult<MadeForYouPromptOutput> {
  return {
    ok: false,
    data: null,
    fallbackText: null,
    fallback: false,
    provider: "gemini",
    model: "fake-model",
    usage: { inputTokens: 0, outputTokens: 0 },
    latencyMs: 1,
    schemaValid: false,
    attempts: 1,
    errorCode: "schema_invalid",
    log: LOG_HANDLE,
  };
}

/** A candidate that passes: both word ids are studied and exist. */
const PASSING_ITEMS: MadeForYouPromptOutput["items"] = [
  { kind: "word", contentId: "w-hello", text: "你好" },
  { kind: "word", contentId: "w-love", text: "我爱你" },
];

/** A candidate with an id that names no content row. */
const UNKNOWN_ID_ITEMS: MadeForYouPromptOutput["items"] = [
  { kind: "word", contentId: "w-does-not-exist", text: "你好" },
];

/** A candidate with an id that exists but was never studied. */
const NOT_STUDIED_ITEMS: MadeForYouPromptOutput["items"] = [
  { kind: "word", contentId: "w-unseen", text: "猫" },
];

describe("GenerateContentService (Story 44-03)", () => {
  let log: CallLog;
  let gateway: FakeGateway;
  let quota: FakeQuota;
  let studiedSet: FakeStudiedSet;
  let service: GenerateContentService;
  /** Builds the service over the same fakes with a pinned clock instant. */
  let withClock: (instant: string) => GenerateContentService;

  beforeEach(() => {
    log = [];
    gateway = new FakeGateway(log);
    quota = new FakeQuota(log);
    studiedSet = new FakeStudiedSet();
    let nextId = 0;
    withClock = (instant: string) =>
      new GenerateContentService({
        studiedSet,
        words: {
          findWordById: async (id) => (WORD_IDS.has(id) ? { id } : null),
          findWordsByIds: async (ids) =>
            ids.flatMap((id) =>
              id in WORD_SIMPLIFIED ? [{ simplified: WORD_SIMPLIFIED[id] }] : [],
            ),
        },
        grammar: {
          findPatternById: async (id) => (GRAMMAR_IDS.has(id) ? { content_id: id } : null),
        },
        guardian: new ContentGuardian(),
        gateway,
        quota,
        newContentId: () => {
          nextId += 1;
          return `set-${nextId}`;
        },
        clock: () => new Date(instant),
      });
    service = withClock(REFUSAL_INSTANT);
  });

  describe("cold start (empty studied set)", () => {
    it("refuses before any model call and charges no quota", async () => {
      studiedSet.keys = new Set<string>();

      await expect(service.generate(REQUEST, USER_ACTOR)).rejects.toBeInstanceOf(
        ContentStudiedSetEmptyError,
      );
      expect(gateway.requests).toHaveLength(0);
      expect(quota.consumeRequests).toHaveLength(0);
      expect(log).toEqual([]);
    });

    it("refuses a studied set that holds grammar keys but no vocabulary", async () => {
      studiedSet.keys = new Set(["grammar:gr_0001"]);

      await expect(service.generate(REQUEST, USER_ACTOR)).rejects.toBeInstanceOf(
        ContentStudiedSetEmptyError,
      );
      expect(log).toEqual([]);
    });

    it("refuses a guest, whose studied set is always empty, with no model call and no charge", async () => {
      studiedSet.keys = new Set<string>();

      await expect(service.generate(REQUEST, GUEST_ACTOR)).rejects.toBeInstanceOf(
        ContentStudiedSetEmptyError,
      );
      expect(studiedSet.owners).toEqual([{ guestKey: "guest-hash" }]);
      expect(gateway.requests).toHaveLength(0);
      expect(quota.consumeRequests).toHaveLength(0);
    });
  });

  describe("quota pre-check", () => {
    it("refuses before any model call when the feature has no headroom", async () => {
      quota.stateValue = { ...quota.stateValue, breaker: { active: true, until: RESET_AT } };

      await expect(service.generate(REQUEST, USER_ACTOR)).rejects.toBeInstanceOf(
        ContentQuotaExhaustedError,
      );
      expect(gateway.requests).toHaveLength(0);
      expect(quota.consumeRequests).toHaveLength(0);
    });

    it("carries the next UTC midnight as resetAt on the headroom refusal", async () => {
      quota.stateValue = { ...quota.stateValue, breaker: { active: true, until: RESET_AT } };

      const error = await service.generate(REQUEST, USER_ACTOR).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ContentQuotaExhaustedError);
      expect((error as ContentQuotaExhaustedError).reason).toBe("headroom");
      expect((error as ContentQuotaExhaustedError).resetAt).toBe(RESET_AT);
    });
  });

  describe("generation and charge", () => {
    it("charges exactly one unit after the Guardian passes, and the charge follows the model call", async () => {
      gateway.results.push(okGeneration(PASSING_ITEMS));

      const response = await service.generate(REQUEST, USER_ACTOR);

      expect(gateway.requests).toHaveLength(1);
      expect(quota.consumeRequests).toEqual([
        { feature: "made_for_you", userId: "user-1", guestKey: null },
      ]);
      expect(log).toEqual(["state", "generate", "consume"]);
      expect(response.quotaRemaining).toBe(0);
      expect(response.resetAt).toBe(RESET_AT);
    });

    it("returns the sanitized set the Guardian produced, with sanitized true", async () => {
      gateway.results.push(okGeneration(PASSING_ITEMS));

      const response = await service.generate(REQUEST, USER_ACTOR);

      expect(response.content.sanitized).toBe(true);
      expect(response.content.contentId).toBe("set-1");
      expect(response.content.items).toEqual(PASSING_ITEMS);
    });

    it("sends no idempotency key with the charge (D7)", async () => {
      gateway.results.push(okGeneration(PASSING_ITEMS));

      await service.generate(REQUEST, USER_ACTOR);

      expect(quota.consumeRequests[0]).not.toHaveProperty("idempotencyKey");
    });

    it("passes the studied word ids to the prompt and the focus when it is set", async () => {
      gateway.results.push(okGeneration(PASSING_ITEMS));

      await service.generate({ ...REQUEST, focus: "vocab" }, USER_ACTOR);

      const prompt = gateway.requests[0].prompt;
      expect(prompt.id).toBe("made_for_you");
      expect(prompt.task).toBe("made_for_you");
      expect(prompt.text).toContain("w-hello, w-love");
      expect(prompt.text).toContain("Use vocabulary items only.");
    });

    it("loads the studied set for a registered learner by user id", async () => {
      gateway.results.push(okGeneration(PASSING_ITEMS));

      await service.generate(REQUEST, USER_ACTOR);

      expect(studiedSet.owners).toEqual([{ userId: "user-1" }]);
    });

    it("refuses with no owner identity and makes no model call", async () => {
      const anonymous: AIUsageContext = { userId: null, guestKey: null };

      await expect(service.generate(REQUEST, anonymous)).rejects.toThrow(
        /Failed to generate content: no learner or guest identity/,
      );
      expect(gateway.requests).toHaveLength(0);
    });
  });

  describe("Guardian rejection and one regeneration", () => {
    it("regenerates once after a rejection, then charges once for the passing body", async () => {
      gateway.results.push(okGeneration(UNKNOWN_ID_ITEMS), okGeneration(PASSING_ITEMS));

      const response = await service.generate(REQUEST, USER_ACTOR);

      expect(gateway.requests).toHaveLength(GENERATE_CONTENT_MAX_ATTEMPTS);
      expect(quota.consumeRequests).toHaveLength(1);
      expect(log).toEqual(["state", "generate", "generate", "consume"]);
      expect(response.content.items).toEqual(PASSING_ITEMS);
    });

    it("returns content_rejected after the second rejection, with no charge", async () => {
      gateway.results.push(okGeneration(UNKNOWN_ID_ITEMS), okGeneration(NOT_STUDIED_ITEMS));

      await expect(service.generate(REQUEST, USER_ACTOR)).rejects.toBeInstanceOf(
        ContentRejectedError,
      );
      expect(gateway.requests).toHaveLength(GENERATE_CONTENT_MAX_ATTEMPTS);
      expect(quota.consumeRequests).toHaveLength(0);
      expect(log).not.toContain("consume");
    });

    it("exposes the content_rejected code and attempt count for the controller", async () => {
      gateway.results.push(okGeneration(UNKNOWN_ID_ITEMS), okGeneration(UNKNOWN_ID_ITEMS));

      const error = await service.generate(REQUEST, USER_ACTOR).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ContentRejectedError);
      expect((error as ContentRejectedError).code).toBe("CONTENT_REJECTED");
      expect((error as ContentRejectedError).attempts).toBe(GENERATE_CONTENT_MAX_ATTEMPTS);
    });
  });

  describe("studied text, targetCount and focus (Story 46-10)", () => {
    const OUTSIDE_TEXT_ITEMS: MadeForYouPromptOutput["items"] = [
      { kind: "word", contentId: "w-hello", text: "你好" },
      { kind: "word", contentId: "w-love", text: "我爱猫" },
    ];
    const TOO_FEW_ITEMS: MadeForYouPromptOutput["items"] = [PASSING_ITEMS[0]];
    const TOO_MANY_ITEMS: MadeForYouPromptOutput["items"] = [
      ...PASSING_ITEMS,
      { kind: "word", contentId: "w-hello", text: "你好" },
    ];
    const GRAMMAR_MIX_ITEMS: MadeForYouPromptOutput["items"] = [
      { kind: "word", contentId: "w-hello", text: "你好" },
      { kind: "grammar", contentId: "gr_0001", text: "你好" },
    ];

    it("fails closed with no charge when the text uses characters outside the studied words", async () => {
      gateway.results.push(okGeneration(OUTSIDE_TEXT_ITEMS), okGeneration(OUTSIDE_TEXT_ITEMS));

      await expect(service.generate(REQUEST, USER_ACTOR)).rejects.toBeInstanceOf(
        ContentRejectedError,
      );
      expect(gateway.requests).toHaveLength(GENERATE_CONTENT_MAX_ATTEMPTS);
      expect(quota.consumeRequests).toHaveLength(0);
    });

    it("regenerates once when the text is outside the studied words, then returns the passing set", async () => {
      gateway.results.push(okGeneration(OUTSIDE_TEXT_ITEMS), okGeneration(PASSING_ITEMS));

      const response = await service.generate(REQUEST, USER_ACTOR);

      expect(response.content.items).toEqual(PASSING_ITEMS);
      expect(quota.consumeRequests).toHaveLength(1);
    });

    it("rejects a set with fewer items than targetCount, with no charge", async () => {
      gateway.results.push(okGeneration(TOO_FEW_ITEMS), okGeneration(TOO_FEW_ITEMS));

      await expect(service.generate(REQUEST, USER_ACTOR)).rejects.toBeInstanceOf(
        ContentRejectedError,
      );
      expect(gateway.requests).toHaveLength(GENERATE_CONTENT_MAX_ATTEMPTS);
      expect(quota.consumeRequests).toHaveLength(0);
    });

    it("rejects a set with more items than targetCount, with no charge", async () => {
      gateway.results.push(okGeneration(TOO_MANY_ITEMS), okGeneration(TOO_MANY_ITEMS));

      await expect(service.generate(REQUEST, USER_ACTOR)).rejects.toBeInstanceOf(
        ContentRejectedError,
      );
      expect(quota.consumeRequests).toHaveLength(0);
    });

    it("retries a wrong count within the attempt budget and charges once for the matching set", async () => {
      gateway.results.push(okGeneration(TOO_FEW_ITEMS), okGeneration(PASSING_ITEMS));

      const response = await service.generate(REQUEST, USER_ACTOR);

      expect(response.content.items).toHaveLength(REQUEST.targetCount);
      expect(log).toEqual(["state", "generate", "generate", "consume"]);
    });

    it("rejects a grammar item when the focus is vocab, with no charge", async () => {
      gateway.results.push(okGeneration(GRAMMAR_MIX_ITEMS), okGeneration(GRAMMAR_MIX_ITEMS));

      await expect(
        service.generate({ ...REQUEST, focus: "vocab" }, USER_ACTOR),
      ).rejects.toBeInstanceOf(ContentRejectedError);
      expect(quota.consumeRequests).toHaveLength(0);
    });

    it("rejects a vocabulary item when the focus is grammar, with no charge", async () => {
      gateway.results.push(okGeneration(PASSING_ITEMS), okGeneration(PASSING_ITEMS));

      await expect(
        service.generate({ ...REQUEST, focus: "grammar" }, USER_ACTOR),
      ).rejects.toBeInstanceOf(ContentRejectedError);
      expect(quota.consumeRequests).toHaveLength(0);
    });

    it("allows both kinds when no focus is set", async () => {
      gateway.results.push(okGeneration(GRAMMAR_MIX_ITEMS));

      const response = await service.generate(REQUEST, USER_ACTOR);

      expect(response.content.items).toEqual(GRAMMAR_MIX_ITEMS);
    });
  });

  describe("gateway failure", () => {
    it("throws a generation error with no regeneration and no charge", async () => {
      gateway.results.push(failedGeneration());

      await expect(service.generate(REQUEST, USER_ACTOR)).rejects.toBeInstanceOf(
        ContentGenerationError,
      );
      expect(gateway.requests).toHaveLength(1);
      expect(quota.consumeRequests).toHaveLength(0);
    });
  });

  describe("charge refused after a passing body", () => {
    it("returns quota_exhausted and does not return the content", async () => {
      gateway.results.push(okGeneration(PASSING_ITEMS));
      quota.consumeDecision = {
        ...quota.consumeDecision,
        allowed: false,
        reason: "guest_quota_exhausted",
      };

      const error = await service.generate(REQUEST, USER_ACTOR).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ContentQuotaExhaustedError);
      expect((error as ContentQuotaExhaustedError).reason).toBe("guest_quota_exhausted");
    });

    it("carries the next UTC midnight from the injected clock as resetAt on the consume refusal", async () => {
      gateway.results.push(okGeneration(PASSING_ITEMS));
      quota.consumeDecision = {
        ...quota.consumeDecision,
        allowed: false,
        reason: "guest_quota_exhausted",
      };

      const error = await service.generate(REQUEST, USER_ACTOR).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ContentQuotaExhaustedError);
      expect((error as ContentQuotaExhaustedError).resetAt).toBe(RESET_AT);
    });
  });

  describe("reset time derivation (next UTC midnight from the clock)", () => {
    it("rolls a late-evening instant over to the next UTC day", async () => {
      service = withClock("2026-12-21T23:59:59.999Z");
      quota.stateValue = { ...quota.stateValue, breaker: { active: true, until: RESET_AT } };

      const error = await service.generate(REQUEST, USER_ACTOR).catch((caught: unknown) => caught);

      expect((error as ContentQuotaExhaustedError).resetAt).toBe("2026-12-22T00:00:00.000Z");
    });

    it("steps to the following day when the instant is exactly UTC midnight", async () => {
      service = withClock("2026-12-22T00:00:00.000Z");
      quota.stateValue = { ...quota.stateValue, breaker: { active: true, until: RESET_AT } };

      const error = await service.generate(REQUEST, USER_ACTOR).catch((caught: unknown) => caught);

      expect((error as ContentQuotaExhaustedError).resetAt).toBe("2026-12-23T00:00:00.000Z");
    });

    it("crosses a month boundary", async () => {
      service = withClock("2026-12-31T12:00:00.000Z");
      quota.stateValue = { ...quota.stateValue, breaker: { active: true, until: RESET_AT } };

      const error = await service.generate(REQUEST, USER_ACTOR).catch((caught: unknown) => caught);

      expect((error as ContentQuotaExhaustedError).resetAt).toBe("2027-01-01T00:00:00.000Z");
    });
  });

  describe("structured-output spike (44-03)", () => {
    it("rejects a schema-valid response whose id names no content row", async () => {
      gateway.results.push(okGeneration(UNKNOWN_ID_ITEMS), okGeneration(UNKNOWN_ID_ITEMS));

      await expect(service.generate(REQUEST, USER_ACTOR)).rejects.toBeInstanceOf(
        ContentRejectedError,
      );
      expect(quota.consumeRequests).toHaveLength(0);
    });

    it("rejects a schema-valid response whose vocabulary id exists but was not studied", async () => {
      gateway.results.push(okGeneration(NOT_STUDIED_ITEMS), okGeneration(NOT_STUDIED_ITEMS));

      await expect(service.generate(REQUEST, USER_ACTOR)).rejects.toBeInstanceOf(
        ContentRejectedError,
      );
      expect(quota.consumeRequests).toHaveLength(0);
    });

    it("treats a malformed generator body (gateway ok false) as a generation error, not a passing body", async () => {
      gateway.results.push(failedGeneration());

      await expect(service.generate(REQUEST, USER_ACTOR)).rejects.toBeInstanceOf(
        ContentGenerationError,
      );
      expect(quota.consumeRequests).toHaveLength(0);
    });
  });
});
