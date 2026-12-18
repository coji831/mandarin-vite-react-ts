/**
 * @file apps/backend/src/modules/ai/__tests__/ai-call-log-repository.test.ts
 * @description Unit tests for `AICallLogRepository` (Epic 34 / Story 34-3):
 *   insert leaves `createdAt` to the DB default and returns the server
 *   timestamp; `ensureMonthPartition` emits exact idempotent DDL.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  executeRawUnsafe: vi.fn(),
  create: vi.fn(),
}));

vi.mock("../../../shared/infrastructure/database/client.js", () => ({
  prisma: {
    $executeRawUnsafe: mocks.executeRawUnsafe,
    aICallLog: { create: mocks.create },
  },
}));

import { AICallLogRepository } from "../repositories/ai-call-log.repository.js";
import type { AICallLogInsert } from "../types/ai-call-log.js";

const baseInsert: AICallLogInsert = {
  id: "row-1",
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

describe("AICallLogRepository (Story 34-3)", () => {
  let repository: AICallLogRepository;

  beforeEach(() => {
    mocks.executeRawUnsafe.mockReset().mockResolvedValue(0);
    mocks.create.mockReset().mockResolvedValue({
      id: "row-1",
      createdAt: new Date("2026-12-18T01:02:03.000Z"),
    });
    repository = new AICallLogRepository();
  });

  it("inserts the row with the pre-generated id and returns the DB createdAt", async () => {
    const handle = await repository.insert(baseInsert);

    expect(handle).toEqual({ id: "row-1", createdAt: "2026-12-18T01:02:03.000Z" });
    expect(mocks.create).toHaveBeenCalledTimes(1);
    const call = mocks.create.mock.calls[0][0] as { data: Record<string, unknown> };
    expect(call.data.id).toBe("row-1");
    expect(call.data).not.toHaveProperty("createdAt");
    expect(call.data).toMatchObject({
      surface: "mnemonics",
      task: "mnemonic_story",
      userId: "user-1",
      inputTokens: 120,
      outputTokens: 80,
      latencyMs: 512,
      schemaValid: true,
      fallback: false,
      ok: true,
      costMicros: 44,
      attempts: 1,
      promptId: "mnemonic_story",
      promptVersion: "v1",
    });
  });

  it("emits idempotent CREATE TABLE IF NOT EXISTS partition DDL with exact month bounds", async () => {
    await repository.ensureMonthPartition(new Date("2026-12-01T00:00:00.000Z"));

    expect(mocks.executeRawUnsafe).toHaveBeenCalledTimes(1);
    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith(
      'CREATE TABLE IF NOT EXISTS "AICallLog_2026_12" PARTITION OF "AICallLog" ' +
        "FOR VALUES FROM ('2026-12-01 00:00:00') TO ('2027-01-01 00:00:00')",
    );
  });

  it("rolls the year over for a December partition", async () => {
    await repository.ensureMonthPartition(new Date("2026-12-15T10:00:00.000Z"));

    const sql = mocks.executeRawUnsafe.mock.calls[0][0] as string;
    expect(sql).toContain('"AICallLog_2026_12"');
    expect(sql).toContain("FROM ('2026-12-01 00:00:00') TO ('2027-01-01 00:00:00')");
  });

  it("rejects an invalid monthStart date without issuing SQL", async () => {
    await expect(repository.ensureMonthPartition(new Date("invalid"))).rejects.toThrow(
      /Failed to ensure AICallLog partition/,
    );
    expect(mocks.executeRawUnsafe).not.toHaveBeenCalled();
  });
});
