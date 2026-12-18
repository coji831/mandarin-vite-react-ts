/**
 * @file apps/backend/src/modules/ai/__tests__/ai-call-log-repository.test.ts
 * @description Unit tests for `AICallLogRepository` (Epic 34 / Story 34-3):
 *   insert leaves `createdAt` to the DB default and returns the server
 *   timestamp; `ensureMonthPartition` emits exact idempotent DDL.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  executeRawUnsafe: vi.fn(),
  queryRawUnsafe: vi.fn(),
  create: vi.fn(),
}));

vi.mock("../../../shared/infrastructure/database/client.js", () => ({
  prisma: {
    $executeRawUnsafe: mocks.executeRawUnsafe,
    $queryRawUnsafe: mocks.queryRawUnsafe,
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
    mocks.queryRawUnsafe.mockReset().mockResolvedValue([]);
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

describe("AICallLogRepository.updateOutcome (Story 34-9)", () => {
  let repository: AICallLogRepository;
  const handle = { id: "row-1", createdAt: "2026-12-18T01:02:03.000Z" };
  const outcomeAt = new Date("2026-12-18T02:00:00.000Z");

  beforeEach(() => {
    mocks.executeRawUnsafe.mockReset().mockResolvedValue(1);
    mocks.queryRawUnsafe.mockReset();
    repository = new AICallLogRepository();
  });

  it("updates only outcome columns addressed by (id, createdAt) — partition-pruned", async () => {
    const affected = await repository.updateOutcome(
      handle,
      { outcome: "accepted", retrievalHit: true, lowConfidence: false, redirect: false },
      outcomeAt,
    );

    expect(affected).toBe(1);
    expect(mocks.executeRawUnsafe).toHaveBeenCalledTimes(1);
    const [sql, ...params] = mocks.executeRawUnsafe.mock.calls[0] as [string, ...unknown[]];
    expect(sql).toContain(
      'UPDATE "AICallLog" SET "outcome" = $1, "outcomeAt" = $2, "retrievalHit" = $3, ' +
        '"lowConfidence" = $4, "redirect" = $5 WHERE "id" = $6 AND "createdAt" = $7',
    );
    // No payload/token mutation; a scrubbed row is still updatable (no payloadScrubbed predicate).
    expect(sql).not.toContain("promptText");
    expect(sql).not.toContain("responseText");
    expect(sql).not.toContain("payloadScrubbed");
    expect(sql).not.toContain("inputTokens");
    expect(sql).not.toContain("outputTokens");
    expect(params).toEqual([
      "accepted",
      outcomeAt,
      true,
      false,
      false,
      "row-1",
      new Date("2026-12-18T01:02:03.000Z"),
    ]);
  });

  it("omits optional booleans that are not present in the patch", async () => {
    await repository.updateOutcome(handle, { outcome: "rejected" }, outcomeAt);

    const [sql, ...params] = mocks.executeRawUnsafe.mock.calls[0] as [string, ...unknown[]];
    expect(sql).toBe(
      'UPDATE "AICallLog" SET "outcome" = $1, "outcomeAt" = $2 WHERE "id" = $3 AND "createdAt" = $4',
    );
    expect(params).toEqual(["rejected", outcomeAt, "row-1", new Date("2026-12-18T01:02:03.000Z")]);
  });

  it("returns 0 when the call id does not match and rejects invalid handles without SQL", async () => {
    mocks.executeRawUnsafe.mockResolvedValue(0);
    expect(await repository.updateOutcome(handle, { outcome: "accepted" }, outcomeAt)).toBe(0);

    mocks.executeRawUnsafe.mockClear();
    await expect(
      repository.updateOutcome(
        { id: "", createdAt: handle.createdAt },
        { outcome: "accepted" },
        outcomeAt,
      ),
    ).rejects.toThrow(/Failed to update AICallLog outcome/);
    await expect(
      repository.updateOutcome(
        { id: "row-1", createdAt: "not-a-date" },
        { outcome: "accepted" },
        outcomeAt,
      ),
    ).rejects.toThrow(/Failed to update AICallLog outcome/);
    expect(mocks.executeRawUnsafe).not.toHaveBeenCalled();
  });
});

describe("AICallLogRepository.aggregateOutcomes (Story 34-9)", () => {
  let repository: AICallLogRepository;
  const from = new Date("2026-11-18T00:00:00.000Z");
  const to = new Date("2026-12-18T00:00:00.000Z");

  beforeEach(() => {
    mocks.queryRawUnsafe.mockReset().mockResolvedValue([
      {
        sample: 9,
        schemaValidCount: 8,
        retrievalDenominator: 6,
        retrievalHitCount: 4,
        outcomeDenominator: 7,
        redirectCount: 1,
      },
    ]);
    repository = new AICallLogRepository();
  });

  it("emits a createdAt-bounded aggregate query with retrieval surfaces bound as params", async () => {
    const result = await repository.aggregateOutcomes(from, to, ["explain", "conversation"]);

    expect(result).toEqual({
      sample: 9,
      schemaValidCount: 8,
      retrievalDenominator: 6,
      retrievalHitCount: 4,
      outcomeDenominator: 7,
      redirectCount: 1,
    });
    const [sql, ...params] = mocks.queryRawUnsafe.mock.calls[0] as [string, ...unknown[]];
    expect(sql).toContain('FROM "AICallLog"');
    expect(sql).toContain('WHERE "createdAt" >= $1 AND "createdAt" <= $2');
    expect(sql).toContain('"surface" IN ($3, $4)');
    expect(sql).toContain('"retrievalHit" IS NOT NULL');
    expect(sql).toContain('"outcome" IS NOT NULL');
    expect(params).toEqual([from, to, "explain", "conversation"]);
  });

  it("uses a FALSE predicate when no retrieval surfaces are supplied", async () => {
    mocks.queryRawUnsafe.mockResolvedValue([]);
    const result = await repository.aggregateOutcomes(from, to, []);

    const [sql, ...params] = mocks.queryRawUnsafe.mock.calls[0] as [string, ...unknown[]];
    expect(sql).toContain("FALSE");
    expect(params).toEqual([from, to]);
    expect(result).toEqual({
      sample: 0,
      schemaValidCount: 0,
      retrievalDenominator: 0,
      retrievalHitCount: 0,
      outcomeDenominator: 0,
      redirectCount: 0,
    });
  });

  it("rejects invalid window bounds without issuing SQL", async () => {
    await expect(repository.aggregateOutcomes(new Date("invalid"), to, [])).rejects.toThrow(
      /Failed to aggregate AICallLog outcomes/,
    );
    expect(mocks.queryRawUnsafe).not.toHaveBeenCalled();
  });
});

describe("AICallLogRepository.aggregateBySurface (Story 34-10)", () => {
  let repository: AICallLogRepository;
  const from = new Date("2026-11-18T12:00:00.000Z");
  const to = new Date("2026-12-18T12:00:00.000Z");

  beforeEach(() => {
    mocks.queryRawUnsafe.mockReset().mockResolvedValue([
      {
        surface: "explain",
        calls: 4,
        inputTokens: 3800,
        outputTokens: 1850,
        costMicros: 1120,
        fallbackCount: 1,
        schemaValidCount: 4,
        latencyMsSum: 1300,
      },
      {
        surface: "conversation",
        calls: 3,
        inputTokens: 5600,
        outputTokens: 2800,
        costMicros: 1680,
        fallbackCount: 1,
        schemaValidCount: 2,
        latencyMsSum: 1700,
      },
    ]);
    repository = new AICallLogRepository();
  });

  it("emits a createdAt-bounded GROUP BY surface query and parses the rows", async () => {
    const rows = await repository.aggregateBySurface(from, to);

    expect(rows).toEqual([
      {
        surface: "explain",
        calls: 4,
        inputTokens: 3800,
        outputTokens: 1850,
        costMicros: 1120,
        fallbackCount: 1,
        schemaValidCount: 4,
        latencyMsSum: 1300,
      },
      {
        surface: "conversation",
        calls: 3,
        inputTokens: 5600,
        outputTokens: 2800,
        costMicros: 1680,
        fallbackCount: 1,
        schemaValidCount: 2,
        latencyMsSum: 1700,
      },
    ]);

    const [sql, ...params] = mocks.queryRawUnsafe.mock.calls[0] as [string, ...unknown[]];
    expect(sql).toContain('FROM "AICallLog"');
    expect(sql).toContain('WHERE "createdAt" >= $1 AND "createdAt" <= $2');
    expect(sql).toContain('GROUP BY "surface" ORDER BY "surface" ASC');
    expect(sql).toContain('COUNT(*) FILTER (WHERE "fallback" = true)');
    expect(sql).toContain('COUNT(*) FILTER (WHERE "schemaValid" = true)');
    expect(sql).toContain('COALESCE(SUM("latencyMs"), 0)');
    expect(params).toEqual([from, to]);
  });

  it("rejects invalid window bounds without issuing SQL", async () => {
    await expect(repository.aggregateBySurface(new Date("invalid"), to)).rejects.toThrow(
      /Failed to aggregate AICallLog by surface/,
    );
    expect(mocks.queryRawUnsafe).not.toHaveBeenCalled();
  });
});

describe("AICallLogRepository retention helpers (Story 34-11)", () => {
  let repository: AICallLogRepository;

  beforeEach(() => {
    mocks.executeRawUnsafe.mockReset().mockResolvedValue(0);
    mocks.queryRawUnsafe.mockReset().mockResolvedValue([]);
    repository = new AICallLogRepository();
  });

  it("lists only AICallLog_YYYY_MM child partitions parsed to UTC month starts", async () => {
    mocks.queryRawUnsafe.mockResolvedValue([
      { name: "AICallLog_2027_01" },
      { name: "AICallLog_2026_12" },
      { name: "AICallLog_other" },
      { name: "AICallLog_2026_13" },
      { name: "AICallLog_2026_12_extra" },
      {},
    ]);

    const partitions = await repository.listMonthPartitions();

    expect(partitions).toEqual([
      { name: "AICallLog_2026_12", monthStart: new Date("2026-12-01T00:00:00.000Z") },
      { name: "AICallLog_2027_01", monthStart: new Date("2027-01-01T00:00:00.000Z") },
    ]);
    const sql = mocks.queryRawUnsafe.mock.calls[0][0] as string;
    expect(sql).toContain("FROM pg_inherits");
    expect(sql).toContain("JOIN pg_class parent ON parent.oid = pg_inherits.inhparent");
    expect(sql).toContain("JOIN pg_class child ON child.oid = pg_inherits.inhrelid");
    expect(sql).toContain("parent.relname = 'AICallLog'");
    expect(sql).toContain("child.relispartition = true");
  });

  it("scrubPayload emits the exact idempotent UPDATE with bound month bounds", async () => {
    mocks.executeRawUnsafe.mockResolvedValue(7);
    const from = new Date("2026-05-01T00:00:00.000Z");
    const to = new Date("2026-06-01T00:00:00.000Z");

    const affected = await repository.scrubPayload(from, to);

    expect(affected).toBe(7);
    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith(
      'UPDATE "AICallLog" SET "promptText" = NULL, "responseText" = NULL, "payloadScrubbed" = true ' +
        'WHERE "createdAt" >= $1 AND "createdAt" < $2 AND "payloadScrubbed" = false',
      from,
      to,
    );
  });

  it("scrubPayload rejects invalid bounds without issuing SQL", async () => {
    await expect(
      repository.scrubPayload(new Date("invalid"), new Date("2026-06-01T00:00:00.000Z")),
    ).rejects.toThrow(/Failed to scrub AICallLog payload/);
    expect(mocks.executeRawUnsafe).not.toHaveBeenCalled();
  });

  it("dropPartition drops only a regex-validated partition name", async () => {
    await repository.dropPartition("AICallLog_2026_12");
    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith('DROP TABLE IF EXISTS "AICallLog_2026_12"');

    mocks.executeRawUnsafe.mockClear();
    for (const invalid of [
      'AICallLog_2026_12"; DROP TABLE "AICallLog',
      "AICallLog_2026_13",
      "AICallLog_2026_1",
      "ActivityEvent_2026_12",
      "AiCallLog_2026_12",
    ]) {
      await expect(repository.dropPartition(invalid)).rejects.toThrow(
        /Failed to use AICallLog partition/,
      );
    }
    expect(mocks.executeRawUnsafe).not.toHaveBeenCalled();
  });
});
