/**
 * @file apps/backend/src/modules/assistant/__tests__/DailyPlanService.test.ts
 * @description Daily-plan service tests (Epic 44 / Story 44-04) with in-memory fakes. Covers the guest path (rule-only,
 *   no read, no model call, no quota, no cache write), the cold start (empty plan, no model call), the cache hit and
 *   the UTC-day rollover with a pinned clock, the single charge after a usable Guardian-checked body, and the summary
 *   failure paths (gateway, Guardian, quota headroom, refused consume), each of which returns the tasks with
 *   `summaryText: null` and charges nothing. A failed summary is negative-cached per UTC day: the second GET makes no
 *   model call, and the marker expires at the next UTC midnight (the fake cache honours TTL against the pinned clock).
 */
import { describe, it, expect, beforeEach } from "vitest";
import type {
  AIQuotaConsumeRequest,
  AIQuotaDecision,
  AIQuotaState,
  IAIQuota,
} from "@mandarin/shared-types";
import type {
  AIGenerateRequest,
  AIGenerateResult,
  IAIGateway,
} from "../../ai/gateway/ai-gateway.types.js";
import type { AICallLogHandle } from "../../ai/types/ai-call-log.js";
import type { AIUsageContext } from "../../ai/types/ai-usage.js";
import type { DailyPlanSummaryPromptOutput } from "../../../prompts/index.js";
import type { ConversationOwner } from "../types/conversation-memory.js";
import {
  DailyPlanService,
  createDailyPlanService,
  dailyPlanCacheKey,
  dailyPlanFailureCacheKey,
  type DailyPlanServiceDeps,
} from "../services/DailyPlanService.js";

const RESET_AT = "2026-12-22T00:00:00.000Z";
const DAY_ONE = new Date("2026-12-21T09:15:00.000Z");
const DAY_TWO = new Date("2026-12-22T00:05:00.000Z");
const USER_ACTOR: AIUsageContext = { userId: "user-1", guestKey: null, idempotencyKey: "req-1" };
const GUEST_ACTOR: AIUsageContext = {
  userId: null,
  guestKey: "guest-hash",
  idempotencyKey: "req-2",
};
const LOG_HANDLE: AICallLogHandle = { id: "log-1", createdAt: "2026-12-21T09:15:00.000Z" };

/** The HSK 1-2 pool the fake word store holds. `w-hello` and `w-love` are studied. */
const HSK12_POOL = ["w-hello", "w-love", "w-a", "w-b", "w-c", "w-d", "w-e", "w-f"];
const STUDIED_KEYS: ReadonlySet<string> = new Set([
  "word:w-hello",
  "word:w-love",
  "grammar:gr_0001",
]);

type CallLog = Array<"generate" | "state" | "consume">;

class FakeGateway implements IAIGateway {
  readonly requests: Array<Pick<AIGenerateRequest<unknown>, "prompt" | "task">> = [];
  readonly results: Array<AIGenerateResult<DailyPlanSummaryPromptOutput>> = [];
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

class ThrowingGateway implements IAIGateway {
  async generate<T>(): Promise<AIGenerateResult<T>> {
    throw new Error("Failed to call gateway: provider unreachable");
  }
}

class FakeQuota implements IAIQuota {
  stateValue: AIQuotaState = {
    feature: "daily_plan_summary",
    used: { calls: 0, inputTokens: null, outputTokens: null },
    limits: { calls: 10, inputTokens: null, outputTokens: null },
    breaker: { active: false, until: null },
  };
  consumeDecision: AIQuotaDecision = {
    allowed: true,
    reason: "ok",
    feature: "daily_plan_summary",
    limit: null,
    remaining: null,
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

/** An in-memory cache that honours TTL against the injected clock, so an entry expires at its set time plus its TTL. */
class FakeCache {
  readonly store = new Map<string, { value: string; expiresAtMs: number }>();
  readonly gets: string[] = [];
  readonly sets: Array<{ key: string; value: string; ttl: number }> = [];

  constructor(private readonly clock: () => Date) {}

  async get(key: string): Promise<string | null> {
    this.gets.push(key);
    const entry = this.store.get(key);
    if (entry === undefined || entry.expiresAtMs <= this.clock().getTime()) {
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string | object, ttl: number): Promise<void> {
    const text = typeof value === "string" ? value : JSON.stringify(value);
    this.sets.push({ key, value: text, ttl });
    this.store.set(key, { value: text, expiresAtMs: this.clock().getTime() + ttl * 1000 });
  }
}

class FakeReviews {
  dueCount = 3;
  readonly calls: Array<{ userId: string | undefined; prefix: string }> = [];

  async countDue(userId: string | undefined, prefix: string): Promise<number> {
    this.calls.push({ userId, prefix });
    return this.dueCount;
  }
}

class FakeWordPool {
  readonly calls: string[] = [];
  async findHsk12WordIds(): Promise<string[]> {
    this.calls.push("findHsk12WordIds");
    return HSK12_POOL;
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

function okSummary(summary: string): AIGenerateResult<DailyPlanSummaryPromptOutput> {
  return {
    ok: true,
    data: { summary },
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

function failedSummary(): AIGenerateResult<DailyPlanSummaryPromptOutput> {
  return {
    ok: false,
    data: null,
    fallbackText: null,
    fallback: false,
    provider: "gemini",
    model: null,
    usage: { inputTokens: 0, outputTokens: 0 },
    latencyMs: 1,
    schemaValid: false,
    attempts: 1,
    errorCode: "provider_error",
    log: LOG_HANDLE,
  };
}

describe("DailyPlanService (Story 44-04)", () => {
  let log: CallLog;
  let gateway: FakeGateway;
  let quota: FakeQuota;
  let cache: FakeCache;
  let reviews: FakeReviews;
  let studiedSet: FakeStudiedSet;
  let wordPool: FakeWordPool;
  let now: Date;

  function build(overrides: Partial<DailyPlanServiceDeps> = {}): DailyPlanService {
    return createDailyPlanService({
      reviews,
      wordPool,
      studiedSet,
      cache: cache as unknown as DailyPlanServiceDeps["cache"],
      gateway,
      quota,
      clock: () => now,
      ...overrides,
    });
  }

  beforeEach(() => {
    log = [];
    gateway = new FakeGateway(log);
    quota = new FakeQuota(log);
    cache = new FakeCache(() => now);
    reviews = new FakeReviews();
    studiedSet = new FakeStudiedSet();
    wordPool = new FakeWordPool();
    now = DAY_ONE;
  });

  describe("guest path", () => {
    it("returns the rule-only plan with no read, no model call, no quota and no cache write", async () => {
      const plan = await build().getPlan(GUEST_ACTOR);

      expect(plan.utcDay).toBe("2026-12-21");
      expect(plan.summaryText).toBeNull();
      expect(plan.nudge).toBeNull();
      expect(plan.tasks.every((task) => !task.available)).toBe(true);
      expect(studiedSet.owners).toHaveLength(0);
      expect(reviews.calls).toHaveLength(0);
      expect(wordPool.calls).toHaveLength(0);
      expect(cache.gets).toHaveLength(0);
      expect(cache.sets).toHaveLength(0);
      expect(gateway.requests).toHaveLength(0);
      expect(log).toEqual([]);
    });
  });

  describe("rule plan for a registered learner", () => {
    it("counts due reviews, unstudied HSK 1-2 words and availability from the stores", async () => {
      gateway.results.push(okSummary("You have 3 reviews and 5 new words today."));
      const plan = await build().getPlan(USER_ACTOR);

      expect(reviews.calls).toEqual([{ userId: "user-1", prefix: "" }]);
      expect(studiedSet.owners).toEqual([{ userId: "user-1" }]);
      expect(plan.tasks).toEqual([
        { kind: "review_due", count: 3, available: true },
        { kind: "new_words", count: 5, available: true },
        { kind: "made_for_you", count: null, available: true },
      ]);
    });

    it("returns the empty plan on cold start with no model call, no quota and no cache read", async () => {
      studiedSet.keys = new Set();
      reviews.dueCount = 0;

      const plan = await build().getPlan(USER_ACTOR);

      expect(plan.summaryText).toBeNull();
      expect(plan.tasks.every((task) => !task.available)).toBe(true);
      expect(gateway.requests).toHaveLength(0);
      expect(log).toEqual([]);
      expect(cache.gets).toHaveLength(0);
    });
  });

  describe("summary generation and charge", () => {
    it("calls the gateway once, checks quota before, charges once after a usable body, and caches for the UTC day", async () => {
      gateway.results.push(okSummary("You have 3 reviews and 5 new words today."));

      const plan = await build().getPlan(USER_ACTOR);

      expect(plan.summaryText).toBe("You have 3 reviews and 5 new words today.");
      expect(log).toEqual(["state", "generate", "consume"]);
      expect(gateway.requests[0]?.task).toBe("daily_plan_summary");
      expect(gateway.requests[0]?.prompt.text).toContain("Review items due today: 3");
      expect(gateway.requests[0]?.prompt.text).toContain("New words scheduled today: 5");
      expect(quota.consumeRequests).toEqual([
        { feature: "daily_plan_summary", userId: "user-1", guestKey: null },
      ]);
      expect(cache.sets).toEqual([
        {
          key: dailyPlanCacheKey("user-1", "2026-12-21"),
          value: "You have 3 reviews and 5 new words today.",
          ttl: 14 * 60 * 60 + 45 * 60,
        },
      ]);
    });

    it("returns the cached summary on a second call the same UTC day with no model call and no charge", async () => {
      gateway.results.push(okSummary("You have 3 reviews and 5 new words today."));
      const service = build();
      await service.getPlan(USER_ACTOR);
      const firstLog = [...log];

      now = new Date("2026-12-21T20:00:00.000Z");
      const second = await service.getPlan(USER_ACTOR);

      expect(second.summaryText).toBe("You have 3 reviews and 5 new words today.");
      expect(log).toEqual(firstLog);
      expect(gateway.requests).toHaveLength(1);
      expect(quota.consumeRequests).toHaveLength(1);
    });

    it("misses the cache after the UTC day rolls over and generates a new summary", async () => {
      gateway.results.push(okSummary("You have 3 reviews and 5 new words today."));
      gateway.results.push(okSummary("You have 3 reviews and 5 new words today, again."));
      const service = build();
      await service.getPlan(USER_ACTOR);

      now = DAY_TWO;
      const nextDay = await service.getPlan(USER_ACTOR);

      expect(nextDay.utcDay).toBe("2026-12-22");
      expect(nextDay.summaryText).toBe("You have 3 reviews and 5 new words today, again.");
      expect(gateway.requests).toHaveLength(2);
      expect(quota.consumeRequests).toHaveLength(2);
      expect(cache.sets.map((set) => set.key)).toEqual([
        dailyPlanCacheKey("user-1", "2026-12-21"),
        dailyPlanCacheKey("user-1", "2026-12-22"),
      ]);
    });
  });

  describe("summary failure returns the tasks without a summary and charges nothing", () => {
    it("returns null when the gateway reports a failure", async () => {
      gateway.results.push(failedSummary());

      const plan = await build().getPlan(USER_ACTOR);

      expect(plan.summaryText).toBeNull();
      expect(plan.tasks.some((task) => task.available)).toBe(true);
      expect(quota.consumeRequests).toHaveLength(0);
      expect(cache.sets.map((set) => set.key)).toEqual([
        dailyPlanFailureCacheKey("user-1", "2026-12-21"),
      ]);
    });

    it("returns null when the gateway throws", async () => {
      const service = build({ gateway: new ThrowingGateway() });

      const plan = await service.getPlan(USER_ACTOR);

      expect(plan.summaryText).toBeNull();
      expect(quota.consumeRequests).toHaveLength(0);
    });

    it("returns null when the summary carries a number the rule plan did not count", async () => {
      gateway.results.push(okSummary("You have 7 reviews today."));

      const plan = await build().getPlan(USER_ACTOR);

      expect(plan.summaryText).toBeNull();
      expect(quota.consumeRequests).toHaveLength(0);
      expect(cache.sets.map((set) => set.key)).toEqual([
        dailyPlanFailureCacheKey("user-1", "2026-12-21"),
      ]);
    });

    it("returns null when the summary contains Chinese characters (invented vocabulary)", async () => {
      gateway.results.push(okSummary("你好 today: 3 reviews."));

      const plan = await build().getPlan(USER_ACTOR);

      expect(plan.summaryText).toBeNull();
      expect(quota.consumeRequests).toHaveLength(0);
    });

    it("does not call the gateway when the summary quota has no headroom", async () => {
      quota.stateValue = { ...quota.stateValue, breaker: { active: true, until: RESET_AT } };

      const plan = await build().getPlan(USER_ACTOR);

      expect(plan.summaryText).toBeNull();
      expect(gateway.requests).toHaveLength(0);
      expect(quota.consumeRequests).toHaveLength(0);
    });

    it("returns null when the consume is refused after a usable body", async () => {
      gateway.results.push(okSummary("You have 3 reviews and 5 new words today."));
      quota.consumeDecision = {
        ...quota.consumeDecision,
        allowed: false,
        reason: "user_budget_exhausted",
      };

      const plan = await build().getPlan(USER_ACTOR);

      expect(plan.summaryText).toBeNull();
      expect(cache.sets.map((set) => set.key)).toEqual([
        dailyPlanFailureCacheKey("user-1", "2026-12-21"),
      ]);
    });
  });

  describe("failed summary is negative-cached until the UTC day ends (Story 44-04 review fix)", () => {
    it("makes zero gateway and quota calls on the second GET after a gateway failure", async () => {
      gateway.results.push(failedSummary());
      const service = build();
      const first = await service.getPlan(USER_ACTOR);
      const firstLog = [...log];

      now = new Date("2026-12-21T20:00:00.000Z");
      const second = await service.getPlan(USER_ACTOR);

      expect(first.summaryText).toBeNull();
      expect(second.summaryText).toBeNull();
      expect(second.tasks).toEqual(first.tasks);
      expect(gateway.requests).toHaveLength(1);
      expect(log).toEqual(firstLog);
      expect(quota.consumeRequests).toHaveLength(0);
      expect(cache.sets).toEqual([
        {
          key: dailyPlanFailureCacheKey("user-1", "2026-12-21"),
          value: "failed",
          ttl: 14 * 60 * 60 + 45 * 60,
        },
      ]);
    });

    it("makes zero gateway calls on the second GET after a Guardian rejection", async () => {
      gateway.results.push(okSummary("You have 7 reviews today."));
      const service = build();
      await service.getPlan(USER_ACTOR);

      now = new Date("2026-12-21T20:00:00.000Z");
      const second = await service.getPlan(USER_ACTOR);

      expect(second.summaryText).toBeNull();
      expect(gateway.requests).toHaveLength(1);
      expect(quota.consumeRequests).toHaveLength(0);
    });

    it("keeps the marker until the UTC day ends and generates again from the next UTC midnight", async () => {
      gateway.results.push(failedSummary());
      gateway.results.push(okSummary("You have 3 reviews and 5 new words today."));
      const service = build();
      await service.getPlan(USER_ACTOR);

      now = new Date("2026-12-21T23:59:59.000Z");
      const lastSecond = await service.getPlan(USER_ACTOR);
      expect(lastSecond.summaryText).toBeNull();
      expect(gateway.requests).toHaveLength(1);

      now = new Date("2026-12-22T00:00:00.000Z");
      const nextDay = await service.getPlan(USER_ACTOR);
      expect(nextDay.utcDay).toBe("2026-12-22");
      expect(nextDay.summaryText).toBe("You have 3 reviews and 5 new words today.");
      expect(gateway.requests).toHaveLength(2);
      expect(quota.consumeRequests).toHaveLength(1);
    });
  });

  describe("practice nudge (Story 44-05)", () => {
    /** 09:15 UTC is 16:15 in Asia/Ho_Chi_Minh: outside quiet hours. */
    const DAYTIME = new Date("2026-12-21T09:15:00.000Z");
    /** 14:00 UTC is 21:00 in Asia/Ho_Chi_Minh: the first quiet hour. */
    const QUIET_START = new Date("2026-12-21T14:00:00.000Z");
    const HCM = "Asia/Ho_Chi_Minh";

    function optInFor(
      ids: ReadonlySet<string> | "all",
      failure: boolean = false,
    ): NonNullable<DailyPlanServiceDeps["optIn"]> {
      return {
        async isOptedIn(userId: string): Promise<boolean> {
          if (failure) {
            throw new Error("Failed to read nudge opt-in: store unavailable");
          }
          return ids === "all" || ids.has(userId);
        },
      };
    }

    function zoneFor(zone: string | null): NonNullable<DailyPlanServiceDeps["timeZone"]> {
      return {
        async timeZoneOf(): Promise<string | null> {
          return zone;
        },
      };
    }

    it("keeps the nudge null by default: the fail-closed opt-in source reports not opted in", async () => {
      now = DAYTIME;
      gateway.results.push(okSummary("You have 3 reviews and 5 new words today."));
      const plan = await build({ timeZone: zoneFor(HCM) }).getPlan(USER_ACTOR);

      expect(plan.nudge).toBeNull();
      expect(plan.summaryText).toBe("You have 3 reviews and 5 new words today.");
    });

    it("returns the control payload with a null message for an opted-in learner in the control bucket", async () => {
      now = DAYTIME;
      gateway.results.push(okSummary("You have 3 reviews and 5 new words today."));
      const plan = await build({ optIn: optInFor("all"), timeZone: zoneFor(HCM) }).getPlan(
        USER_ACTOR,
      );

      expect(plan.nudge).toEqual({
        ruleId: "nudge.review_due.v1",
        experimentId: "nudge_review_due_v1",
        variant: "control",
        message: null,
      });
    });

    it("returns the nudge message for an opted-in learner in the nudge bucket", async () => {
      now = DAYTIME;
      gateway.results.push(okSummary("You have 3 reviews and 5 new words today."));
      const nudgeUser: AIUsageContext = { userId: "user-2", guestKey: null, idempotencyKey: "r" };
      const plan = await build({ optIn: optInFor("all"), timeZone: zoneFor(HCM) }).getPlan(
        nudgeUser,
      );

      expect(plan.nudge?.variant).toBe("nudge");
      expect(plan.nudge?.message).toBe(
        "You have 3 reviews due. A few minutes now keeps them fresh.",
      );
    });

    it("returns null inside quiet hours even for an opted-in learner", async () => {
      now = QUIET_START;
      gateway.results.push(okSummary("You have 3 reviews and 5 new words today."));
      const plan = await build({ optIn: optInFor("all"), timeZone: zoneFor(HCM) }).getPlan(
        USER_ACTOR,
      );

      expect(plan.nudge).toBeNull();
    });

    it("returns null when the learner timezone is missing (fails closed)", async () => {
      now = DAYTIME;
      const plan = await build({ optIn: optInFor("all"), timeZone: zoneFor(null) }).getPlan(
        USER_ACTOR,
      );

      expect(plan.nudge).toBeNull();
    });

    it("returns null when no review is due", async () => {
      now = DAYTIME;
      reviews.dueCount = 0;
      gateway.results.push(okSummary("You have 0 reviews and 5 new words today."));
      const plan = await build({ optIn: optInFor("all"), timeZone: zoneFor(HCM) }).getPlan(
        USER_ACTOR,
      );

      expect(plan.nudge).toBeNull();
    });

    it("returns null on a cold start (no studied vocabulary), even with reviews due", async () => {
      now = DAYTIME;
      studiedSet.keys = new Set();
      gateway.results.push(okSummary("You have 3 reviews and 0 new words today."));
      const plan = await build({ optIn: optInFor("all"), timeZone: zoneFor(HCM) }).getPlan(
        USER_ACTOR,
      );

      expect(reviews.dueCount).toBe(3);
      expect(plan.nudge).toBeNull();
    });

    it("returns null when the opt-in read throws, and the summary still returns", async () => {
      now = DAYTIME;
      gateway.results.push(okSummary("You have 3 reviews and 5 new words today."));
      const plan = await build({ optIn: optInFor("all", true), timeZone: zoneFor(HCM) }).getPlan(
        USER_ACTOR,
      );

      expect(plan.nudge).toBeNull();
      expect(plan.summaryText).toBe("You have 3 reviews and 5 new words today.");
    });

    it("never returns a nudge for a guest", async () => {
      now = DAYTIME;
      const plan = await build({ optIn: optInFor("all"), timeZone: zoneFor(HCM) }).getPlan(
        GUEST_ACTOR,
      );

      expect(plan.nudge).toBeNull();
      expect(reviews.calls).toHaveLength(0);
    });
  });
});
