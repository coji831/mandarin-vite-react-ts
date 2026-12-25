/**
 * @file apps/backend/src/modules/ai/__tests__/ai-gateway.test.ts
 * @description Unit tests for `AIGateway` (Epic 34 / Story 34-4) with fake
 * providers, a fake flag store and a fake writer: task routing, fallback on
 * provider error / timeout / schema-invalid output, fence stripping, exactly
 * one writer call per generate, result fields and cost computation.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const { infoMock, warnMock } = vi.hoisted(() => ({ infoMock: vi.fn(), warnMock: vi.fn() }));

// shared/config warns once at import time when REDIS_URL is unset (as in CI);
// ignore that known startup line when asserting on gateway warnings.
const REDIS_UNAVAILABLE_WARN = "REDIS_URL not set — Redis cache unavailable";

function gatewayWarns() {
  return warnMock.mock.calls.filter(
    ([message]) => !String(message).includes(REDIS_UNAVAILABLE_WARN),
  );
}

vi.mock("../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: infoMock,
    warn: warnMock,
    error: vi.fn(),
    debug: vi.fn(),
  })),
}));

import { GeminiTimeoutError } from "../../../shared/infrastructure/external/GeminiClient.js";
import { resolvePrompt } from "../../../prompts/index.js";
import { buildAIFlagDefaults } from "../services/ai-flag-defaults.js";
import { FeatureFlagStore } from "../services/feature-flag.store.js";
import {
  AIGateway,
  classifyProviderError,
  parseStructuredOutput,
  stripJsonFences,
} from "../gateway/ai-gateway.js";
import type {
  AIProvider,
  AIProviderConfig,
  AIProviderResponse,
} from "../gateway/gemini-provider.js";
import type { AIFlagKey } from "../types/ai-flags.js";
import { AICallLogWriter } from "../services/ai-call-log-writer.service.js";
import { InMemoryQuotaCounterStore } from "../services/quota-counter.store.js";
import type { AICallLogEntry, AICallLogInsert } from "../types/ai-call-log.js";
import type { AICallLogRepository } from "../repositories/ai-call-log.repository.js";

/** Sample numbers for these tests, independent of the shipped defaults. */
const PINNED: Partial<Record<AIFlagKey, unknown>> = {
  "ai.cost.rates": {
    "gemini-3.1-flash-lite": { inputPer1MUsd: 0.1, outputPer1MUsd: 0.4 },
    "gemini-3.1-pro": { inputPer1MUsd: 1.25, outputPer1MUsd: 10.0 },
    tts: { per1kCharsUsd: 0.016 },
    asr: { perMinuteUsd: 0.0167 },
  },
};

class FakeFlags extends FeatureFlagStore {
  constructor(private readonly overrides: Partial<Record<AIFlagKey, unknown>> = {}) {
    super();
  }
  async get<T>(key: AIFlagKey): Promise<T> {
    if (key in this.overrides) return this.overrides[key] as T;
    if (key in PINNED) return PINNED[key] as T;
    return buildAIFlagDefaults()[key] as T;
  }
  async set(): Promise<void> {
    /* not used */
  }
  async snapshot(): Promise<Record<AIFlagKey, unknown>> {
    return buildAIFlagDefaults();
  }
}

interface FakeProviderCall {
  config: AIProviderConfig;
  requests: Array<Parameters<AIProvider["generate"]>[0]>;
}

function setup(overrides?: Partial<Record<AIFlagKey, unknown>>) {
  const calls: FakeProviderCall[] = [];
  const behaviours = new Map<
    string,
    (request: Parameters<AIProvider["generate"]>[0]) => Promise<AIProviderResponse>
  >();
  const createProvider = (config: AIProviderConfig): AIProvider => {
    const call: FakeProviderCall = { config, requests: [] };
    calls.push(call);
    return {
      id: config.id,
      kind: config.kind,
      model: config.model,
      generate: async (request) => {
        call.requests.push(request);
        const behaviour = behaviours.get(config.id);
        if (!behaviour) throw new Error(`no behaviour for ${config.id}`);
        return behaviour(request);
      },
    };
  };
  const record = vi.fn(async (_entry: AICallLogEntry) => ({
    id: "log-1",
    createdAt: "2026-12-18T00:00:00.000Z",
  }));
  const writer = { record } as unknown as AICallLogWriter;
  let clock = new Date("2026-12-18T00:00:00.000Z").getTime();
  const gateway = new AIGateway({
    flags: new FakeFlags(overrides),
    writer,
    createProvider,
    now: () => {
      const value = new Date(clock);
      clock += 25;
      return value;
    },
  });
  return { gateway, calls, behaviours, record };
}

function jsonResponse(
  text: string,
  inputTokens = 0,
  outputTokens = 0,
  model = "m",
): AIProviderResponse {
  return {
    text,
    finishReason: "STOP",
    usage: { inputTokens, outputTokens, totalTokens: inputTokens + outputTokens },
    model,
  };
}

const mnemonicPrompt = () =>
  resolvePrompt("mnemonic_story", { character: "好", radicalIds: ["r1"] });

const context = {
  surface: "mnemonics" as const,
  userId: "user-1",
  guestKey: null,
  requestId: "req-1",
};

describe("AIGateway (Story 34-4)", () => {
  beforeEach(() => {
    infoMock.mockReset();
    warnMock.mockReset();
  });

  it("routes workhorse tasks to flash-lite then pro and records one row", async () => {
    const { gateway, calls, behaviours, record } = setup();
    behaviours.set("gemini-3.1-flash-lite", async () =>
      jsonResponse('{"text":"story"}', 1000, 500, "models/gemini-3.1-flash-lite"),
    );

    const result = await gateway.generate({
      task: "mnemonic_story",
      prompt: mnemonicPrompt(),
      context,
    });

    expect(calls.map((c) => c.config)).toEqual([
      { id: "gemini-3.1-flash-lite", kind: "gemini", model: "models/gemini-3.1-flash-lite" },
    ]);
    expect(calls[0].requests[0]).toEqual({
      promptText: expect.stringContaining("Mandarin Chinese teacher"),
      maxTokens: 300,
      temperature: 0.8,
      timeoutMs: undefined,
      responseMimeType: "application/json",
    });
    expect(result).toMatchObject({
      ok: true,
      data: { text: "story" },
      fallbackText: null,
      fallback: false,
      provider: "gemini",
      model: "models/gemini-3.1-flash-lite",
      usage: { inputTokens: 1000, outputTokens: 500 },
      schemaValid: true,
      attempts: 1,
      log: { id: "log-1", createdAt: "2026-12-18T00:00:00.000Z" },
    });
    expect(result.errorCode).toBeUndefined();

    expect(record).toHaveBeenCalledTimes(1);
    const row = record.mock.calls[0][0] as unknown as Record<string, unknown>;
    expect(row).toMatchObject({
      surface: "mnemonics",
      task: "mnemonic_story",
      userId: "user-1",
      guestKey: null,
      provider: "gemini",
      model: "models/gemini-3.1-flash-lite",
      promptId: "mnemonic_story",
      promptVersion: "v1",
      inputTokens: 1000,
      outputTokens: 500,
      schemaValid: true,
      fallback: false,
      ok: true,
      errorCode: null,
      costMicros: 300, // round(1000*0.1 + 500*0.4)
      attempts: 1,
      responseText: '{"text":"story"}',
      requestId: "req-1",
    });
    expect(typeof row.promptText).toBe("string");
  });

  it("routes quality tasks to pro first", async () => {
    const { gateway, calls, behaviours } = setup();
    behaviours.set("gemini-3.1-pro", async () =>
      jsonResponse(
        '{"sentences":[{"index":0,"text":"你好。"}]}',
        1000,
        500,
        "models/gemini-3.1-pro",
      ),
    );

    const result = await gateway.generate({
      task: "passage_generation",
      prompt: resolvePrompt("passage_generation", { topic: "t", hskLevel: 1 }),
      context: { surface: "passage", userId: "user-1" },
    });

    expect(calls[0].config).toEqual({
      id: "gemini-3.1-pro",
      kind: "gemini",
      model: "models/gemini-3.1-flash-lite",
    });
    expect(result.ok).toBe(true);
    expect(result.data).toEqual({ sentences: [{ index: 0, text: "你好。" }] });
  });

  it("falls back to the next provider on provider error (attempts 2, fallback true)", async () => {
    const { gateway, calls, behaviours, record } = setup();
    behaviours.set("gemini-3.1-flash-lite", async () => {
      throw new Error("provider boom");
    });
    behaviours.set("gemini-3.1-pro", async () =>
      jsonResponse('{"text":"from pro"}', 1000, 500, "models/gemini-3.1-pro"),
    );

    const result = await gateway.generate({
      task: "mnemonic_story",
      prompt: mnemonicPrompt(),
      context,
    });

    expect(calls.map((c) => c.config.id)).toEqual(["gemini-3.1-flash-lite", "gemini-3.1-pro"]);
    expect(result).toMatchObject({
      ok: true,
      data: { text: "from pro" },
      fallback: true,
      fallbackText: null,
      attempts: 2,
      model: "models/gemini-3.1-pro",
      schemaValid: true,
    });
    expect(record).toHaveBeenCalledTimes(1);
    expect(record.mock.calls[0][0]).toMatchObject({
      attempts: 2,
      fallback: true,
      ok: true,
      model: "models/gemini-3.1-pro",
      inputTokens: 1000,
      outputTokens: 500,
      costMicros: 6250, // round(1000*1.25 + 500*10)
    });
  });

  it("falls back on timeout", async () => {
    const { gateway, behaviours } = setup();
    behaviours.set("gemini-3.1-flash-lite", async () => {
      throw new GeminiTimeoutError(5000);
    });
    behaviours.set("gemini-3.1-pro", async () =>
      jsonResponse('{"text":"ok"}', 10, 5, "models/gemini-3.1-pro"),
    );

    const result = await gateway.generate({
      task: "mnemonic_story",
      prompt: mnemonicPrompt(),
      context,
    });

    expect(result.ok).toBe(true);
    expect(result.fallback).toBe(true);
    expect(result.attempts).toBe(2);
    expect(result.errorCode).toBeUndefined();
  });

  it("falls back on schema-invalid output and sums usage/cost across attempts", async () => {
    const { gateway, behaviours, record } = setup();
    behaviours.set("gemini-3.1-flash-lite", async () =>
      jsonResponse('{"text": 5}', 100, 50, "models/gemini-3.1-flash-lite"),
    );
    behaviours.set("gemini-3.1-pro", async () =>
      jsonResponse('{"text":"good"}', 200, 100, "models/gemini-3.1-pro"),
    );

    const result = await gateway.generate({
      task: "mnemonic_story",
      prompt: mnemonicPrompt(),
      context,
    });

    expect(result).toMatchObject({
      ok: true,
      data: { text: "good" },
      fallback: true,
      attempts: 2,
      usage: { inputTokens: 300, outputTokens: 150 },
      schemaValid: true,
    });
    expect(record.mock.calls[0][0]).toMatchObject({
      inputTokens: 300,
      outputTokens: 150,
      costMicros: 1280, // round(100*0.1+50*0.4)=30 + round(200*1.25+100*10)=1250
    });
  });

  it("parses fenced JSON output", async () => {
    const { gateway, behaviours } = setup();
    behaviours.set("gemini-3.1-flash-lite", async () =>
      jsonResponse('```json\n{"text":"fenced"}\n```', 0, 0, "models/gemini-3.1-flash-lite"),
    );

    const result = await gateway.generate({
      task: "mnemonic_story",
      prompt: mnemonicPrompt(),
      context,
    });

    expect(result.data).toEqual({ text: "fenced" });
  });

  it("returns deterministic fallback with errorCode when a single provider fails", async () => {
    const { gateway, behaviours, record } = setup({
      "ai.routing.taskProviders": { mnemonic_story: ["gemini-3.1-flash-lite"] },
    });
    behaviours.set("gemini-3.1-flash-lite", async () => {
      throw new Error("boom");
    });

    const result = await gateway.generate({
      task: "mnemonic_story",
      prompt: mnemonicPrompt(),
      context,
    });

    expect(result).toMatchObject({
      ok: false,
      data: null,
      fallback: true,
      provider: "deterministic",
      model: "models/gemini-3.1-flash-lite",
      schemaValid: false,
      attempts: 1,
      errorCode: "provider_error",
    });
    expect(result.fallbackText).toBe(
      "We couldn't generate a response right now. Please try again later.",
    );
    expect(record).toHaveBeenCalledTimes(1);
    expect(record.mock.calls[0][0]).toMatchObject({
      provider: "deterministic",
      ok: false,
      fallback: true,
      schemaValid: false,
      errorCode: "provider_error",
      attempts: 1,
    });
  });

  it("reports schema_invalid when the only provider returns invalid structured output", async () => {
    const { gateway, behaviours, record } = setup({
      "ai.routing.taskProviders": { mnemonic_story: ["gemini-3.1-flash-lite"] },
    });
    behaviours.set("gemini-3.1-flash-lite", async () =>
      jsonResponse("not json at all", 100, 20, "models/gemini-3.1-flash-lite"),
    );

    const result = await gateway.generate({
      task: "mnemonic_story",
      prompt: mnemonicPrompt(),
      context,
    });

    expect(result.ok).toBe(false);
    expect(result.errorCode).toBe("schema_invalid");
    expect(result.usage).toEqual({ inputTokens: 100, outputTokens: 20 });
    expect(record.mock.calls[0][0]).toMatchObject({
      errorCode: "schema_invalid",
      inputTokens: 100,
      outputTokens: 20,
      costMicros: 18, // round(100*0.1 + 20*0.4)
    });
  });

  it("reports all_providers_failed when every provider in the chain fails", async () => {
    const { gateway, behaviours, record } = setup();
    behaviours.set("gemini-3.1-flash-lite", async () =>
      jsonResponse("{bad", 0, 0, "models/gemini-3.1-flash-lite"),
    );
    behaviours.set("gemini-3.1-pro", async () =>
      jsonResponse("{bad", 0, 0, "models/gemini-3.1-pro"),
    );

    const result = await gateway.generate({
      task: "mnemonic_story",
      prompt: mnemonicPrompt(),
      context,
    });

    expect(result.ok).toBe(false);
    expect(result.attempts).toBe(2);
    expect(result.errorCode).toBe("all_providers_failed");
    expect(record).toHaveBeenCalledTimes(1);
  });

  it("handles a task missing from the routing table as all_providers_failed (0 attempts)", async () => {
    const { gateway, calls, record } = setup({ "ai.routing.taskProviders": {} });

    const result = await gateway.generate({
      task: "mnemonic_story",
      prompt: mnemonicPrompt(),
      context,
    });

    expect(result.ok).toBe(false);
    expect(result.attempts).toBe(0);
    expect(result.errorCode).toBe("all_providers_failed");
    expect(calls).toHaveLength(0);
    expect(record).toHaveBeenCalledTimes(1);
    expect(record.mock.calls[0][0]).toMatchObject({ attempts: 0, ok: false });
  });

  it("skips an unknown provider id and continues the chain", async () => {
    const { gateway, calls, behaviours } = setup({
      "ai.routing.taskProviders": { mnemonic_story: ["unknown-id", "gemini-3.1-flash-lite"] },
    });
    behaviours.set("gemini-3.1-flash-lite", async () =>
      jsonResponse('{"text":"ok"}', 0, 0, "models/gemini-3.1-flash-lite"),
    );

    const result = await gateway.generate({
      task: "mnemonic_story",
      prompt: mnemonicPrompt(),
      context,
    });

    expect(calls.map((c) => c.config.id)).toEqual(["gemini-3.1-flash-lite"]);
    expect(result.ok).toBe(true);
    expect(result.attempts).toBe(1);
    expect(result.fallback).toBe(true); // final attempt was not the primary chain entry
  });

  it("never logs prompt text", async () => {
    const { gateway, behaviours } = setup();
    behaviours.set("gemini-3.1-flash-lite", async () =>
      jsonResponse('{"text":"ok"}', 0, 0, "models/gemini-3.1-flash-lite"),
    );

    await gateway.generate({ task: "mnemonic_story", prompt: mnemonicPrompt(), context });

    expect(JSON.stringify(infoMock.mock.calls)).not.toContain("Mandarin Chinese teacher");
  });

  it("computes non-zero cost when GEMINI_MODEL overrides the routing model (provider-id rate key)", async () => {
    const { gateway, behaviours, record } = setup({
      "ai.routing.providers": {
        "gemini-3.1-flash-lite": { kind: "gemini", model: "models/custom-flash" },
        "gemini-3.1-pro": { kind: "gemini", model: "models/custom-pro" },
      },
    });
    behaviours.set("gemini-3.1-flash-lite", async () =>
      jsonResponse('{"text":"story"}', 1000, 500, "models/custom-flash"),
    );

    const result = await gateway.generate({
      task: "mnemonic_story",
      prompt: mnemonicPrompt(),
      context,
    });

    expect(result.ok).toBe(true);
    expect(result.model).toBe("models/custom-flash");
    expect(record.mock.calls[0][0]).toMatchObject({
      costMicros: 300, // round(1000*0.1 + 500*0.4) via provider-id rate key
    });
    expect(gatewayWarns()).toEqual([]);
  });

  it("computes non-zero cost end-to-end with a GEMINI_MODEL env override", async () => {
    const prevModel = process.env.GEMINI_MODEL;
    process.env.GEMINI_MODEL = "models/gemini-env-override";
    try {
      vi.resetModules();
      const { buildAIFlagDefaults: buildOverriddenDefaults } =
        await import("../services/ai-flag-defaults.js");
      const overridden = buildOverriddenDefaults();
      expect(overridden["ai.routing.providers"]["gemini-3.1-flash-lite"]).toEqual({
        kind: "gemini",
        model: "models/gemini-env-override",
      });

      const behaviours = new Map<
        string,
        (request: Parameters<AIProvider["generate"]>[0]) => Promise<AIProviderResponse>
      >();
      behaviours.set("gemini-3.1-flash-lite", async () =>
        jsonResponse('{"text":"story"}', 1000, 500, "models/gemini-env-override"),
      );
      const calls: FakeProviderCall[] = [];
      const createProvider = (config: AIProviderConfig): AIProvider => {
        const call: FakeProviderCall = { config, requests: [] };
        calls.push(call);
        return {
          id: config.id,
          kind: config.kind,
          model: config.model,
          generate: async (request) => {
            call.requests.push(request);
            const behaviour = behaviours.get(config.id);
            if (!behaviour) throw new Error(`no behaviour for ${config.id}`);
            return behaviour(request);
          },
        };
      };
      const record = vi.fn(async (_entry: AICallLogEntry) => ({
        id: "log-env",
        createdAt: "2026-12-18T00:00:00.000Z",
      }));
      const gateway = new AIGateway({
        flags: new FakeFlags({
          "ai.routing.providers": overridden["ai.routing.providers"],
          "ai.cost.rates": overridden["ai.cost.rates"],
        }),
        writer: { record } as unknown as AICallLogWriter,
        createProvider,
      });

      const result = await gateway.generate({
        task: "mnemonic_story",
        prompt: mnemonicPrompt(),
        context,
      });

      expect(result.ok).toBe(true);
      expect(calls[0].config.model).toBe("models/gemini-env-override");
      expect(record.mock.calls[0][0]).toMatchObject({
        model: "models/gemini-env-override",
        costMicros: 1000, // round(1000*0.1 + 500*0.4) via provider-id rate key
      });
      expect(gatewayWarns()).toEqual([]);
    } finally {
      if (prevModel === undefined) {
        delete process.env.GEMINI_MODEL;
      } else {
        process.env.GEMINI_MODEL = prevModel;
      }
      vi.resetModules();
    }
  });

  it("warns and records zero cost when no rate matches the provider id or model", async () => {
    const { gateway, behaviours, record } = setup({
      "ai.cost.rates": {
        tts: { per1kCharsUsd: 0.016 },
        asr: { perMinuteUsd: 0.0167 },
      },
    });
    behaviours.set("gemini-3.1-flash-lite", async () =>
      jsonResponse('{"text":"story"}', 1000, 500, "models/gemini-3.1-flash-lite"),
    );

    const result = await gateway.generate({
      task: "mnemonic_story",
      prompt: mnemonicPrompt(),
      context,
    });

    expect(result.ok).toBe(true);
    expect(record.mock.calls[0][0]).toMatchObject({ costMicros: 0 });
    expect(warnMock).toHaveBeenCalledWith(
      expect.stringContaining("AI cost rate not configured"),
      expect.objectContaining({
        provider: "gemini-3.1-flash-lite",
        model: "models/gemini-3.1-flash-lite",
      }),
    );
  });
});

describe("AIGateway + real AICallLogWriter (Story 34-4)", () => {
  beforeEach(() => {
    infoMock.mockReset();
    warnMock.mockReset();
  });

  function setupRealWriter(
    overrides: Partial<Record<AIFlagKey, unknown>>,
    createProvider: () => AIProvider = () => {
      throw new Error("provider factory boom");
    },
  ) {
    const rows: AICallLogInsert[] = [];
    const insert = vi.fn(async (entry: AICallLogInsert) => {
      rows.push(entry);
      return { id: entry.id, createdAt: "2026-12-18T00:00:00.000Z" };
    });
    const repository = { insert } as unknown as AICallLogRepository;
    const NOW = new Date("2026-12-18T00:00:00.000Z");
    const counterStore = new InMemoryQuotaCounterStore({ now: () => NOW.getTime() });
    const writer = new AICallLogWriter(repository, counterStore, {
      now: () => NOW,
      generateId: () => `row-${rows.length + 1}`,
    });
    const gateway = new AIGateway({
      flags: new FakeFlags(overrides),
      writer,
      createProvider,
      now: () => NOW,
    });
    return { gateway, rows, counterStore, insert };
  }

  it("writes one AICallLog row (attempts: 0) when the task is missing from the routing table", async () => {
    const { gateway, rows, counterStore, insert } = setupRealWriter({
      "ai.routing.taskProviders": {},
    });

    const result = await gateway.generate({
      task: "mnemonic_story",
      prompt: mnemonicPrompt(),
      context,
    });

    expect(result.ok).toBe(false);
    expect(result.attempts).toBe(0);
    expect(result.errorCode).toBe("all_providers_failed");
    expect(insert).toHaveBeenCalledTimes(1);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      attempts: 0,
      ok: false,
      fallback: true,
      schemaValid: false,
      provider: "deterministic",
      errorCode: "all_providers_failed",
    });
    expect(await counterStore.hgetall("aicall:user-1:2026-12-18")).toEqual({
      inputTokens: "0",
      outputTokens: "0",
      calls: "1",
    });
  });

  it("writes one AICallLog row (attempts: 0) when every provider id in the chain is unknown", async () => {
    const { gateway, rows, insert } = setupRealWriter({
      "ai.routing.taskProviders": { mnemonic_story: ["unknown-a", "unknown-b"] },
    });

    const result = await gateway.generate({
      task: "mnemonic_story",
      prompt: mnemonicPrompt(),
      context,
    });

    expect(result.ok).toBe(false);
    expect(result.attempts).toBe(0);
    expect(result.errorCode).toBe("all_providers_failed");
    expect(insert).toHaveBeenCalledTimes(1);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ attempts: 0, ok: false, errorCode: "all_providers_failed" });
  });

  it("writes one AICallLog row (attempts: 0) when the provider factory throws", async () => {
    const { gateway, rows, insert } = setupRealWriter(
      { "ai.routing.taskProviders": { mnemonic_story: ["gemini-3.1-flash-lite"] } },
      () => {
        throw new Error("factory boom");
      },
    );

    const result = await gateway.generate({
      task: "mnemonic_story",
      prompt: mnemonicPrompt(),
      context,
    });

    expect(result.ok).toBe(false);
    expect(result.attempts).toBe(0);
    expect(result.errorCode).toBe("all_providers_failed");
    expect(insert).toHaveBeenCalledTimes(1);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ attempts: 0, ok: false, errorCode: "all_providers_failed" });
  });
});

describe("gateway helpers (Story 34-4)", () => {
  it("stripJsonFences strips fenced and trims whitespace", () => {
    expect(stripJsonFences('```json\n{ "a": 1 }\n```')).toBe('{ "a": 1 }');
    expect(stripJsonFences("  {}  ")).toBe("{}");
  });

  it("parseStructuredOutput rejects empty, non-JSON and schema-invalid text", () => {
    const schema = mnemonicPrompt().schema;
    expect(parseStructuredOutput("", schema)).toEqual({ ok: false });
    expect(parseStructuredOutput("nope", schema)).toEqual({ ok: false });
    expect(parseStructuredOutput('{"text":1}', schema)).toEqual({ ok: false });
    expect(parseStructuredOutput('{"text":"ok"}', schema)).toEqual({
      ok: true,
      data: { text: "ok" },
    });
  });

  it("classifyProviderError maps timeout errors", () => {
    expect(classifyProviderError(new GeminiTimeoutError(1))).toBe("timeout");
    const named = new Error("x");
    named.name = "TimeoutError";
    expect(classifyProviderError(named)).toBe("timeout");
    expect(classifyProviderError(new Error("Request timeout"))).toBe("timeout");
    expect(classifyProviderError(new Error("boom"))).toBe("provider_error");
    expect(classifyProviderError("weird")).toBe("provider_error");
  });
});
