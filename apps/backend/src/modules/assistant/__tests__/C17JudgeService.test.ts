/**
 * @file apps/backend/src/modules/assistant/__tests__/C17JudgeService.test.ts
 * @description C17 judge service tests (Epic 44 / Story 44-06) with in-memory fakes. Covers the sample gate (no judge
 *   and no record for an unsampled set), one judge call and one record for a sampled set, the record schema, the
 *   system cap (exhausted and unavailable skip the call and log the skip), and failures that are caught and never
 *   reach the caller. The scheduler collects the judge promises so each test awaits them deterministically.
 */
import { describe, it, expect } from "vitest";
import type { GeneratedItem } from "@mandarin/shared-types";
import type {
  AIGenerateRequest,
  AIGenerateResult,
  IAIGateway,
} from "../../ai/gateway/ai-gateway.types.js";
import type { C17JudgePromptOutput } from "../../../prompts/index.js";
import type { C17JudgeLogRecord } from "../types/c17-judge.js";
import { C17JudgeService, type C17JudgeServiceDeps } from "../services/C17JudgeService.js";

const SAMPLED_ID = "cid-0009";
const UNSAMPLED_ID = "cid-0001";
const ACTOR = { userId: "user-1", guestKey: null, idempotencyKey: "req-1" };
const ITEMS: GeneratedItem[] = [
  { kind: "word", contentId: "w-hello", text: "你好" },
  { kind: "grammar", contentId: "gr_0001", text: "我爱你" },
];

function judgeResult(
  verdict: "acceptable" | "unacceptable",
): AIGenerateResult<C17JudgePromptOutput> {
  return {
    ok: true,
    data: { verdict },
    fallbackText: null,
    fallback: false,
    provider: "gemini",
    model: "fake-model",
    usage: { inputTokens: 5, outputTokens: 5 },
    latencyMs: 1,
    schemaValid: true,
    attempts: 1,
    log: { id: "log-judge", createdAt: "2026-12-21T00:00:00.000Z" },
  };
}

class FakeGateway implements IAIGateway {
  readonly requests: AIGenerateRequest<C17JudgePromptOutput>[] = [];
  behaviour: () => Promise<AIGenerateResult<C17JudgePromptOutput>> = async () =>
    judgeResult("acceptable");

  async generate<T>(request: AIGenerateRequest<T>): Promise<AIGenerateResult<T>> {
    this.requests.push(request as unknown as AIGenerateRequest<C17JudgePromptOutput>);
    return (await this.behaviour()) as unknown as AIGenerateResult<T>;
  }
}

class FakeCounter {
  readonly counts = new Map<string, number>();
  readonly calls: Array<{ key: string; amount: number; resetAtEpoch: number }> = [];
  failure: Error | null = null;

  async incrementString(key: string, amount: number, resetAtEpoch: number): Promise<number> {
    this.calls.push({ key, amount, resetAtEpoch });
    if (this.failure !== null) {
      throw this.failure;
    }
    const next = (this.counts.get(key) ?? 0) + amount;
    this.counts.set(key, next);
    return next;
  }
}

interface Harness {
  gateway: FakeGateway;
  counter: FakeCounter;
  emitted: C17JudgeLogRecord[];
  pending: Promise<void>[];
  service: C17JudgeService;
}

function setup(overrides: Partial<C17JudgeServiceDeps> = {}): Harness {
  const gateway = new FakeGateway();
  const counter = new FakeCounter();
  const emitted: C17JudgeLogRecord[] = [];
  const pending: Promise<void>[] = [];
  const service = new C17JudgeService({
    gateway,
    counter,
    dailyCallCap: 50,
    now: () => new Date("2026-12-21T12:00:00.000Z"),
    scheduler: (task) => {
      pending.push(task());
    },
    emit: (record) => emitted.push(record),
    ...overrides,
  });
  return { gateway, counter, emitted, pending, service };
}

async function settle(pending: Promise<void>[]): Promise<void> {
  await Promise.all(pending);
}

describe("C17JudgeService sample gate (Story 44-06)", () => {
  it("never calls the judge and writes no record for an unsampled set", async () => {
    const { gateway, counter, emitted, pending, service } = setup();

    service.submit({ contentId: UNSAMPLED_ID, items: ITEMS, actor: ACTOR });
    await settle(pending);

    expect(pending).toHaveLength(0);
    expect(gateway.requests).toHaveLength(0);
    expect(counter.calls).toHaveLength(0);
    expect(emitted).toHaveLength(0);
  });

  it("judges a sampled set once and writes one record with the pinned schema", async () => {
    const { gateway, emitted, pending, service } = setup();

    service.submit({ contentId: SAMPLED_ID, items: ITEMS, actor: ACTOR });
    await settle(pending);

    expect(gateway.requests).toHaveLength(1);
    expect(gateway.requests[0].task).toBe("c17_judge");
    expect(emitted).toEqual([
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

  it("records agreement false for an unacceptable verdict", async () => {
    const { gateway, emitted, pending, service } = setup();
    gateway.behaviour = async () => judgeResult("unacceptable");

    service.submit({ contentId: SAMPLED_ID, items: ITEMS, actor: ACTOR });
    await settle(pending);

    expect(emitted[0]).toMatchObject({
      verdict: "unacceptable",
      agreement: false,
      capDecision: "allowed",
    });
  });

  it("sends the judge no learner identifier, no content id and no learner data", async () => {
    const { gateway, pending, service } = setup();

    service.submit({ contentId: SAMPLED_ID, items: ITEMS, actor: ACTOR });
    await settle(pending);

    const prompt = gateway.requests[0].prompt;
    expect(prompt.id).toBe("c17_judge");
    expect(prompt.text).toContain("你好");
    expect(prompt.text).not.toContain(SAMPLED_ID);
    expect(prompt.text).not.toContain("user-1");
    expect(prompt.text).not.toContain("w-hello");
  });

  it("gives the gateway a null learner identity so no per-learner counter is written", async () => {
    const { gateway, pending, service } = setup();

    service.submit({ contentId: SAMPLED_ID, items: ITEMS, actor: ACTOR });
    await settle(pending);

    expect(gateway.requests[0].context).toMatchObject({
      surface: "c17_judge",
      userId: null,
      guestKey: null,
    });
  });
});

describe("C17JudgeService system cap (Story 44-06)", () => {
  it("skips the judge with no model call and logs the skip when the cap is exhausted", async () => {
    const { gateway, emitted, pending, service } = setup({ dailyCallCap: 0 });

    service.submit({ contentId: SAMPLED_ID, items: ITEMS, actor: ACTOR });
    await settle(pending);

    expect(gateway.requests).toHaveLength(0);
    expect(emitted).toEqual([
      {
        event: "c17_judge",
        contentId: SAMPLED_ID,
        verdict: null,
        agreement: null,
        sampled: true,
        capDecision: "exhausted",
      },
    ]);
  });

  it("allows judged calls up to the cap and skips the next one", async () => {
    const { gateway, emitted, pending, service } = setup({ dailyCallCap: 1 });

    service.submit({ contentId: SAMPLED_ID, items: ITEMS, actor: ACTOR });
    service.submit({ contentId: "cid-0032", items: ITEMS, actor: ACTOR });
    await settle(pending);

    expect(gateway.requests).toHaveLength(1);
    expect(emitted.map((record) => record.capDecision).sort()).toEqual(["allowed", "exhausted"]);
    expect(emitted.find((record) => record.capDecision === "allowed")?.contentId).toBe(SAMPLED_ID);
    expect(emitted.find((record) => record.capDecision === "exhausted")?.verdict).toBeNull();
  });

  it("keys the counter by UTC day with the next UTC midnight as the expiry", async () => {
    const { counter, pending, service } = setup();

    service.submit({ contentId: SAMPLED_ID, items: ITEMS, actor: ACTOR });
    await settle(pending);

    expect(counter.calls).toEqual([
      {
        key: "c17_judge:calls:2026-12-21",
        amount: 1,
        resetAtEpoch: Math.floor(Date.parse("2026-12-22T00:00:00.000Z") / 1000),
      },
    ]);
  });

  it("skips the judge and logs the skip when the cap counter is unavailable (fails closed)", async () => {
    const { gateway, counter, emitted, pending, service } = setup();
    counter.failure = new Error("counter down");

    service.submit({ contentId: SAMPLED_ID, items: ITEMS, actor: ACTOR });
    await expect(settle(pending)).resolves.toBeUndefined();

    expect(gateway.requests).toHaveLength(0);
    expect(emitted[0]).toMatchObject({ verdict: null, capDecision: "unavailable" });
  });
});

describe("C17JudgeService failures never reach the learner (Story 44-06)", () => {
  it("catches a gateway throw and still writes a record with no verdict", async () => {
    const { gateway, emitted, pending, service } = setup();
    gateway.behaviour = async () => {
      throw new Error("gateway exploded");
    };

    service.submit({ contentId: SAMPLED_ID, items: ITEMS, actor: ACTOR });

    await expect(settle(pending)).resolves.toBeUndefined();
    expect(emitted[0]).toEqual({
      event: "c17_judge",
      contentId: SAMPLED_ID,
      verdict: null,
      agreement: null,
      sampled: true,
      capDecision: "allowed",
    });
  });

  it("writes a record with no verdict when the gateway returns ok false", async () => {
    const { gateway, emitted, pending, service } = setup();
    gateway.behaviour = async () => ({
      ...judgeResult("acceptable"),
      ok: false,
      data: null,
      schemaValid: false,
      errorCode: "schema_invalid",
    });

    service.submit({ contentId: SAMPLED_ID, items: ITEMS, actor: ACTOR });
    await settle(pending);

    expect(emitted[0]).toMatchObject({ verdict: null, agreement: null, capDecision: "allowed" });
  });

  it("does not throw from submit when the record writer throws", async () => {
    const { pending, service } = setup({
      emit: () => {
        throw new Error("log sink down");
      },
    });

    expect(() =>
      service.submit({ contentId: SAMPLED_ID, items: ITEMS, actor: ACTOR }),
    ).not.toThrow();
    await expect(settle(pending)).resolves.toBeUndefined();
  });
});

describe("C17JudgeService default scheduler (Story 44-06)", () => {
  it("defers the judge past the synchronous submit so the response is not held", async () => {
    const gateway = new FakeGateway();
    const counter = new FakeCounter();
    const emitted: C17JudgeLogRecord[] = [];
    const service = new C17JudgeService({
      gateway,
      counter,
      dailyCallCap: 50,
      emit: (record) => emitted.push(record),
    });

    service.submit({ contentId: SAMPLED_ID, items: ITEMS, actor: ACTOR });
    expect(gateway.requests).toHaveLength(0);

    await new Promise((resolve) => setImmediate(resolve));
    await new Promise((resolve) => setImmediate(resolve));

    expect(gateway.requests).toHaveLength(1);
    expect(emitted).toHaveLength(1);
  });
});
