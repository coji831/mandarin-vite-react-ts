/**
 * @file apps/backend/src/modules/activity/__tests__/activity-retention-repository.test.ts
 * @description Unit tests for the retention SQL methods on
 *   `ActivityEventRepository` (Epic 32 / Story 32-4): partition DDL generation,
 *   identifier validation, partition listing/parsing and parameterized
 *   `deleteBefore`.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  executeRawUnsafe: vi.fn(),
  queryRaw: vi.fn(),
  create: vi.fn(),
}));

vi.mock("../../../shared/infrastructure/database/client.js", () => ({
  prisma: {
    $executeRawUnsafe: mocks.executeRawUnsafe,
    $queryRaw: mocks.queryRaw,
    activityEvent: { create: mocks.create },
  },
}));

import { ActivityEventRepository } from "../repositories/ActivityEventRepository.js";

describe("ActivityEventRepository retention SQL (Story 32-4)", () => {
  let repository: ActivityEventRepository;

  beforeEach(() => {
    mocks.executeRawUnsafe.mockReset().mockResolvedValue(0);
    mocks.queryRaw.mockReset().mockResolvedValue([]);
    repository = new ActivityEventRepository();
  });

  it("emits idempotent CREATE TABLE IF NOT EXISTS DDL with exact month bounds", async () => {
    await repository.ensureMonthPartition(new Date("2026-12-01T00:00:00.000Z"));

    expect(mocks.executeRawUnsafe).toHaveBeenCalledTimes(1);
    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith(
      'CREATE TABLE IF NOT EXISTS "ActivityEvent_2026_12" PARTITION OF "ActivityEvent" ' +
        "FOR VALUES FROM ('2026-12-01 00:00:00') TO ('2027-01-01 00:00:00')",
    );
  });

  it("rolls the year over for a December partition", async () => {
    await repository.ensureMonthPartition(new Date("2026-12-15T10:00:00.000Z"));

    const sql = mocks.executeRawUnsafe.mock.calls[0][0] as string;
    expect(sql).toContain('"ActivityEvent_2026_12"');
    expect(sql).toContain("FROM ('2026-12-01 00:00:00') TO ('2027-01-01 00:00:00')");
  });

  it("rejects an invalid monthStart date without issuing SQL", async () => {
    await expect(repository.ensureMonthPartition(new Date("invalid"))).rejects.toThrow(
      /Failed to ensure ActivityEvent partition/,
    );
    expect(mocks.executeRawUnsafe).not.toHaveBeenCalled();
  });

  it("lists only ActivityEvent_YYYY_MM child partitions parsed to UTC month starts", async () => {
    mocks.queryRaw.mockResolvedValue([
      { name: "ActivityEvent_2027_01" },
      { name: "ActivityEvent_2026_12" },
      { name: "ActivityEvent_other" },
      { name: "ActivityEvent_2026_13" },
      { name: "ActivityEvent_2026_12_extra" },
      {},
    ]);

    const partitions = await repository.listMonthPartitions();

    expect(partitions).toEqual([
      { name: "ActivityEvent_2026_12", monthStart: new Date("2026-12-01T00:00:00.000Z") },
      { name: "ActivityEvent_2027_01", monthStart: new Date("2027-01-01T00:00:00.000Z") },
    ]);
  });

  it("drops only a validated partition name", async () => {
    await repository.dropPartition("ActivityEvent_2026_12");
    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith(
      'DROP TABLE IF EXISTS "ActivityEvent_2026_12"',
    );

    mocks.executeRawUnsafe.mockClear();
    for (const invalid of [
      'ActivityEvent_2026_12"; DROP TABLE "ActivityEvent',
      "ActivityEvent_2026_13",
      "ActivityEvent_2026_1",
      "OtherTable_2026_12",
    ]) {
      await expect(repository.dropPartition(invalid)).rejects.toThrow(
        /Failed to use ActivityEvent partition/,
      );
    }
    expect(mocks.executeRawUnsafe).not.toHaveBeenCalled();
  });

  it("deleteBefore binds the cutoff parameter and targets the boundary partition", async () => {
    mocks.executeRawUnsafe.mockResolvedValue(7);
    const cutoff = new Date("2024-12-17T00:00:00.000Z");

    const deleted = await repository.deleteBefore(cutoff, "ActivityEvent_2024_12");

    expect(deleted).toBe(7);
    expect(mocks.executeRawUnsafe).toHaveBeenCalledTimes(1);
    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith(
      'DELETE FROM "ActivityEvent_2024_12" WHERE "createdAt" < $1',
      cutoff,
    );
  });

  it("deleteBefore targets the parent table when no boundary partition is supplied", async () => {
    mocks.executeRawUnsafe.mockResolvedValue(3);
    const cutoff = new Date("2024-12-17T00:00:00.000Z");

    const deleted = await repository.deleteBefore(cutoff);

    expect(deleted).toBe(3);
    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith(
      'DELETE FROM "ActivityEvent" WHERE "createdAt" < $1',
      cutoff,
    );
  });

  it("deleteBefore rejects an invalid boundary partition or cutoff", async () => {
    const cutoff = new Date("2024-12-17T00:00:00.000Z");
    await expect(repository.deleteBefore(cutoff, "BadName")).rejects.toThrow(
      /Failed to use ActivityEvent partition/,
    );
    await expect(repository.deleteBefore(new Date("invalid"))).rejects.toThrow(
      /Failed to delete expired ActivityEvent rows/,
    );
    expect(mocks.executeRawUnsafe).not.toHaveBeenCalled();
  });
});
