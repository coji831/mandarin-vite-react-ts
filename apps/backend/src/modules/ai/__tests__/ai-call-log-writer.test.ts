/**
 * @file apps/backend/src/modules/ai/__tests__/ai-call-log-writer.test.ts
 * @description Unit tests for `AICallLogWriter.record` (Epic 34 / Story 34-3):
 *   row shape + DB-default createdAt, registered aicall counter calls, guest
 *   guestspend + breaker hook, guest-less no-counter, failure swallowed,
 *   strict Zod rejects PII keys and empty usage records zeros.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const { error, warn } = vi.hoisted(() => ({ error: vi.fn(), warn: vi.fn() }));

vi.mock("../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn,
    error,
    debug: vi.fn(),
  })),
}));

import { AICallLogWriter } from "../services/ai-call-log-writer.service.js";
import { keyResetAtEpochSeconds, utcDateFromIso } from "../services/quota-time.js";
import { InMemoryQuotaCounterStore } from "../services/quota-counter.store.js";
import type { AICallLogRepository } from "../repositories/ai-call-log.repository.js";
import type { AICallLogEntry, AICallLogHandle } from "../types/ai-call-log.js";

const NOW = new Date("2026-12-18T12:00:00.000Z");
const ROW_CREATED_AT = "2026-12-18T23:59:59.000Z";
const EXPECTED_EPOCH = Math.floor(Date.UTC(2026, 11, 19, 1, 0, 0, 0) / 1000);

const baseEntry: AICallLogEntry = {
  surface: "mnemonics",
  task: "mnemonic_story",
  userId: "user-1",
  guestKey: null,
  provider: "gemini",
  model: "models/gemini-3.1-flash-lite",
  promptId: "mnemonic_story",
  promptVersion: "v1",
  inputTokens: 120,
  outputTokens: 80,
  latencyMs: 512,
  schemaValid: true,
  fallback: false,
  ok: true,
  errorCode: null,
  costMicros: 44,
  attempts: 1,
  promptText: "prompt",
  responseText: '{"text":"story"}',
  requestId: "req-1",
};

describe("AICallLogWriter.record (Story 34-3)", () => {
  let repository: { insert: ReturnType<typeof vi.fn> };
  let counterStore: InMemoryQuotaCounterStore;
  let writer: AICallLogWriter;

  beforeEach(() => {
    error.mockReset();
    warn.mockReset();
    repository = {
      insert: vi.fn().mockResolvedValue({
        id: "row-1",
        createdAt: ROW_CREATED_AT,
      } satisfies AICallLogHandle),
    };
    counterStore = new InMemoryQuotaCounterStore({ now: () => NOW.getTime() });
    writer = new AICallLogWriter(repository as unknown as AICallLogRepository, counterStore, {
      now: () => NOW,
      generateId: () => "pre-generated-id",
    });
  });

  it("tells the cost alerts after each recorded call", async () => {
    const onRecorded = vi.fn();
    const notifying = new AICallLogWriter(
      repository as unknown as AICallLogRepository,
      counterStore,
      { onRecorded },
    );

    await notifying.record(baseEntry);

    expect(onRecorded).toHaveBeenCalledTimes(1);
  });

  it("inserts the row with a pre-generated id and returns the DB handle", async () => {
    const handle = await writer.record(baseEntry);

    expect(handle).toEqual({ id: "row-1", createdAt: ROW_CREATED_AT });
    expect(repository.insert).toHaveBeenCalledTimes(1);
    const inserted = repository.insert.mock.calls[0][0] as Record<string, unknown>;
    expect(inserted).toMatchObject({
      id: "pre-generated-id",
      surface: "mnemonics",
      task: "mnemonic_story",
      userId: "user-1",
      provider: "gemini",
      promptId: "mnemonic_story",
      promptVersion: "v1",
      inputTokens: 120,
      outputTokens: 80,
      latencyMs: 512,
      schemaValid: true,
      fallback: false,
      ok: true,
      costMicros: 44,
      attempts: 1,
      requestId: "req-1",
    });
    expect(inserted).not.toHaveProperty("createdAt");
  });

  it("increments aicall:<userId>:<date> (inputTokens, outputTokens, calls) for registered calls", async () => {
    const spy = vi.spyOn(counterStore, "incrementHash");

    await writer.record(baseEntry);

    expect(spy).toHaveBeenCalledTimes(3);
    expect(spy).toHaveBeenNthCalledWith(
      1,
      "aicall:user-1:2026-12-18",
      "inputTokens",
      120,
      EXPECTED_EPOCH,
    );
    expect(spy).toHaveBeenNthCalledWith(
      2,
      "aicall:user-1:2026-12-18",
      "outputTokens",
      80,
      EXPECTED_EPOCH,
    );
    expect(spy).toHaveBeenNthCalledWith(3, "aicall:user-1:2026-12-18", "calls", 1, EXPECTED_EPOCH);

    const hash = await counterStore.hgetall("aicall:user-1:2026-12-18");
    expect(hash).toEqual({ inputTokens: "120", outputTokens: "80", calls: "1" });
    // Registered calls never touch guestspend.
    expect(await counterStore.getString("guestspend:2026-12-18")).toBeNull();
  });

  it("increments guestspend:<date> and invokes the breaker hook for guest calls", async () => {
    const onGuestSpend = vi.fn();
    const guestWriter = new AICallLogWriter(
      repository as unknown as AICallLogRepository,
      counterStore,
      { now: () => NOW, generateId: () => "g-1", onGuestSpend },
    );

    await guestWriter.record({
      ...baseEntry,
      userId: null,
      guestKey: "abc123def4567890",
      costMicros: 500,
    });

    expect(await counterStore.getString("guestspend:2026-12-18")).toBe("500");
    expect(onGuestSpend).toHaveBeenCalledWith(500, "2026-12-18");
    expect(await counterStore.hgetall("aicall:user-1:2026-12-18")).toEqual({});
  });

  it("writes no counter for a guest-less internal call (null userId and null guestKey)", async () => {
    const hashSpy = vi.spyOn(counterStore, "incrementHash");
    const stringSpy = vi.spyOn(counterStore, "incrementString");

    await writer.record({ ...baseEntry, userId: null, guestKey: null });

    expect(hashSpy).not.toHaveBeenCalled();
    expect(stringSpy).not.toHaveBeenCalled();
  });

  it("swallows a DB insert failure and returns a synthetic handle", async () => {
    repository.insert.mockRejectedValue(new Error("db down"));

    const handle = await writer.record(baseEntry);

    expect(handle).toEqual({ id: "pre-generated-id", createdAt: NOW.toISOString() });
    expect(error).toHaveBeenCalled();
  });

  it("swallows counter failures and still returns the handle", async () => {
    vi.spyOn(counterStore, "incrementHash").mockRejectedValue(new Error("redis down"));

    const handle = await writer.record(baseEntry);

    expect(handle).toEqual({ id: "row-1", createdAt: ROW_CREATED_AT });
    expect(warn).toHaveBeenCalled();
  });

  it("rejects a PII key via strict validation without writing", async () => {
    const withPii = {
      ...baseEntry,
      audioBase64: "AAAA",
    } as unknown as AICallLogEntry;

    const handle = await writer.record(withPii);

    expect(handle).toEqual({ id: "pre-generated-id", createdAt: NOW.toISOString() });
    expect(repository.insert).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalled();
  });

  it("rejects an unknown key via the strict schema", async () => {
    const withUnknown = { ...baseEntry, surprise: true } as unknown as AICallLogEntry;

    const handle = await writer.record(withUnknown);

    expect(handle.id).toBe("pre-generated-id");
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it("accepts attempts: 0 for an empty provider chain and inserts the row", async () => {
    await writer.record({
      ...baseEntry,
      ok: false,
      schemaValid: false,
      fallback: true,
      errorCode: "all_providers_failed",
      attempts: 0,
    });

    expect(repository.insert).toHaveBeenCalledTimes(1);
    const inserted = repository.insert.mock.calls[0][0] as Record<string, unknown>;
    expect(inserted).toMatchObject({
      attempts: 0,
      ok: false,
      schemaValid: false,
      fallback: true,
      errorCode: "all_providers_failed",
    });
  });

  it("records zeros for empty usage and defaults attempts to 1", async () => {
    const minimal: AICallLogEntry = {
      surface: "asr",
      task: "explain",
      provider: "deterministic",
      promptId: "explain",
      promptVersion: "v1",
      latencyMs: 0,
      schemaValid: false,
      fallback: true,
      ok: false,
    };

    await writer.record(minimal);

    const inserted = repository.insert.mock.calls[0][0] as Record<string, unknown>;
    expect(inserted).toMatchObject({
      inputTokens: 0,
      outputTokens: 0,
      costMicros: 0,
      attempts: 1,
      userId: null,
      guestKey: null,
      model: null,
      errorCode: null,
    });
  });

  it("derives the UTC date key and EXPIREAT epoch (next UTC midnight + 1 h)", () => {
    expect(utcDateFromIso(ROW_CREATED_AT)).toBe("2026-12-18");
    expect(keyResetAtEpochSeconds("2026-12-18")).toBe(EXPECTED_EPOCH);
    expect(keyResetAtEpochSeconds("2026-12-31")).toBe(
      Math.floor(Date.UTC(2027, 0, 1, 1, 0, 0, 0) / 1000),
    );
  });
});
