/**
 * @file apps/backend/src/modules/activity/__tests__/activity-retention-service.test.ts
 * @description Unit tests for `ActivityRetentionService` (Epic 32 / Story
 *   32-4): upcoming partition ensure (idempotent, UTC month starts, failure
 *   logged-and-swallowed), explicit purge rules (drop fully expired, bounded
 *   boundary delete, boundary-date edge), month-math helpers and a static
 *   guard that no timer or bootstrap purge exists.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ActivityRetentionService,
  addMonthsUtc,
  monthStartUtc,
} from "../services/ActivityRetentionService.js";
import { partitionNameFor } from "../partition-naming.js";
import type { ActivityEventRepository } from "../repositories/ActivityEventRepository.js";

interface FakeRepository {
  insert: ReturnType<typeof vi.fn>;
  ensureMonthPartition: ReturnType<typeof vi.fn>;
  listMonthPartitions: ReturnType<typeof vi.fn>;
  dropPartition: ReturnType<typeof vi.fn>;
  deleteBefore: ReturnType<typeof vi.fn>;
}

function createFakeRepository(): FakeRepository {
  return {
    insert: vi.fn(),
    ensureMonthPartition: vi.fn().mockResolvedValue(undefined),
    listMonthPartitions: vi.fn().mockResolvedValue([]),
    dropPartition: vi.fn().mockResolvedValue(undefined),
    deleteBefore: vi.fn().mockResolvedValue(0),
  };
}

function partition(name: string, monthStartIso: string) {
  return { name, monthStart: new Date(monthStartIso) };
}

describe("activity retention month math helpers (Story 32-4)", () => {
  it("monthStartUtc returns the UTC month start", () => {
    expect(monthStartUtc(new Date("2026-12-17T19:38:38.372Z")).toISOString()).toBe(
      "2026-12-01T00:00:00.000Z",
    );
  });

  it("addMonthsUtc rolls years and clamps day overflow", () => {
    expect(addMonthsUtc(new Date("2026-12-01T00:00:00.000Z"), 1).toISOString()).toBe(
      "2027-01-01T00:00:00.000Z",
    );
    expect(addMonthsUtc(new Date("2027-01-01T00:00:00.000Z"), -1).toISOString()).toBe(
      "2026-12-01T00:00:00.000Z",
    );
    expect(addMonthsUtc(new Date("2026-01-31T12:00:00.000Z"), 1).toISOString()).toBe(
      "2026-02-28T12:00:00.000Z",
    );
  });

  it("partitionNameFor formats YYYY_MM and rejects out-of-range values", () => {
    expect(partitionNameFor(2026, 12)).toBe("ActivityEvent_2026_12");
    expect(partitionNameFor(2027, 1)).toBe("ActivityEvent_2027_01");
    expect(() => partitionNameFor(2026, 13)).toThrow(
      /Failed to build ActivityEvent partition name: invalid month/,
    );
    expect(() => partitionNameFor(2026, 1.5)).toThrow(
      /Failed to build ActivityEvent partition name: invalid month/,
    );
    expect(() => partitionNameFor(0, 1)).toThrow(
      /Failed to build ActivityEvent partition name: invalid year/,
    );
  });
});

describe("ActivityRetentionService.ensureUpcomingPartitions (Story 32-4)", () => {
  let repository: FakeRepository;
  let service: ActivityRetentionService;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warnSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    repository = createFakeRepository();
    service = new ActivityRetentionService(repository as unknown as ActivityEventRepository, 24);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("ensures the current and next UTC month partitions with exact month starts", async () => {
    await service.ensureUpcomingPartitions(new Date("2026-12-17T19:38:38.372Z"));

    expect(repository.ensureMonthPartition).toHaveBeenCalledTimes(2);
    expect(repository.ensureMonthPartition.mock.calls.map((call) => call[0])).toEqual([
      new Date("2026-12-01T00:00:00.000Z"),
      new Date("2027-01-01T00:00:00.000Z"),
    ]);
  });

  it("is idempotent on repeat invocations", async () => {
    const now = new Date("2026-12-17T00:00:00.000Z");
    await service.ensureUpcomingPartitions(now);
    await service.ensureUpcomingPartitions(now);

    expect(repository.ensureMonthPartition).toHaveBeenCalledTimes(4);
    expect(repository.ensureMonthPartition.mock.calls.map((call) => call[0])).toEqual([
      new Date("2026-12-01T00:00:00.000Z"),
      new Date("2027-01-01T00:00:00.000Z"),
      new Date("2026-12-01T00:00:00.000Z"),
      new Date("2027-01-01T00:00:00.000Z"),
    ]);
  });

  it("logs and resolves when the repository rejects (never crashes boot)", async () => {
    repository.ensureMonthPartition.mockRejectedValue(new Error("db down"));

    await expect(
      service.ensureUpcomingPartitions(new Date("2026-12-17T00:00:00.000Z")),
    ).resolves.toBeUndefined();

    expect(warnSpy).toHaveBeenCalled();
    expect(String(warnSpy.mock.calls[0][0])).toContain(
      "Failed to ensure ActivityEvent month partitions",
    );
  });

  it("onModuleInit runs ensureUpcomingPartitions and resolves on failure", async () => {
    await expect(service.onModuleInit()).resolves.toBeUndefined();
    expect(repository.ensureMonthPartition).toHaveBeenCalledTimes(2);

    repository.ensureMonthPartition.mockRejectedValue(new Error("db down"));
    await expect(service.onModuleInit()).resolves.toBeUndefined();
  });
});

describe("ActivityRetentionService.purgeExpired (Story 32-4)", () => {
  let repository: FakeRepository;
  let service: ActivityRetentionService;

  beforeEach(() => {
    repository = createFakeRepository();
    service = new ActivityRetentionService(repository as unknown as ActivityEventRepository, 24);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("drops only fully expired partitions and deletes the straddling boundary once", async () => {
    repository.listMonthPartitions.mockResolvedValue([
      partition("ActivityEvent_2024_10", "2024-10-01T00:00:00.000Z"),
      partition("ActivityEvent_2024_11", "2024-11-01T00:00:00.000Z"),
      partition("ActivityEvent_2024_12", "2024-12-01T00:00:00.000Z"),
      partition("ActivityEvent_2025_01", "2025-01-01T00:00:00.000Z"),
      partition("ActivityEvent_2026_12", "2026-12-01T00:00:00.000Z"),
    ]);
    repository.deleteBefore.mockResolvedValue(5);

    const result = await service.purgeExpired(new Date("2026-12-17T00:00:00.000Z"));

    expect(repository.dropPartition.mock.calls.map((call) => call[0])).toEqual([
      "ActivityEvent_2024_10",
      "ActivityEvent_2024_11",
    ]);
    expect(repository.deleteBefore).toHaveBeenCalledTimes(1);
    expect(repository.deleteBefore).toHaveBeenCalledWith(
      new Date("2024-12-17T00:00:00.000Z"),
      "ActivityEvent_2024_12",
    );
    expect(result).toEqual({
      droppedPartitions: ["ActivityEvent_2024_10", "ActivityEvent_2024_11"],
      deletedRows: 5,
    });
  });

  it("drops a partition whose range end equals cutoff and does no boundary delete", async () => {
    // now − 24 months = 2025-01-01T00:00:00.000Z (exactly a month boundary).
    repository.listMonthPartitions.mockResolvedValue([
      partition("ActivityEvent_2024_12", "2024-12-01T00:00:00.000Z"),
      partition("ActivityEvent_2025_01", "2025-01-01T00:00:00.000Z"),
      partition("ActivityEvent_2025_02", "2025-02-01T00:00:00.000Z"),
    ]);

    const result = await service.purgeExpired(new Date("2027-01-01T00:00:00.000Z"));

    expect(repository.dropPartition.mock.calls.map((call) => call[0])).toEqual([
      "ActivityEvent_2024_12",
    ]);
    expect(repository.deleteBefore).not.toHaveBeenCalled();
    expect(result).toEqual({
      droppedPartitions: ["ActivityEvent_2024_12"],
      deletedRows: 0,
    });
  });

  it("drops nothing and deletes nothing when no partition is expired or straddling", async () => {
    repository.listMonthPartitions.mockResolvedValue([
      partition("ActivityEvent_2026_12", "2026-12-01T00:00:00.000Z"),
    ]);

    const result = await service.purgeExpired(new Date("2026-12-17T00:00:00.000Z"));

    expect(repository.dropPartition).not.toHaveBeenCalled();
    expect(repository.deleteBefore).not.toHaveBeenCalled();
    expect(result).toEqual({ droppedPartitions: [], deletedRows: 0 });
  });
});

describe("activity retention no-timer / no-bootstrap-purge guard (Story 32-4)", () => {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const ACTIVITY_ROOT = path.resolve(__dirname, "..");

  function productionSources(dir: string): Array<{ file: string; source: string }> {
    const files: Array<{ file: string; source: string }> = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "__tests__") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...productionSources(full));
        continue;
      }
      if (entry.name.endsWith(".ts")) {
        files.push({ file: full, source: fs.readFileSync(full, "utf-8") });
      }
    }
    return files;
  }

  it("contains no setInterval or setTimeout in activity production sources", () => {
    for (const { file, source } of productionSources(ACTIVITY_ROOT)) {
      const code = source
        .split(/\r?\n/)
        .filter((line) => !/^\s*(?:\/\/|\*|\/\*)/.test(line))
        .join("\n");
      expect(code, `${file} must not schedule timers`).not.toMatch(
        /\bset(?:Interval|Timeout)\s*\(/,
      );
    }
  });

  it("does not call purgeExpired from onModuleInit or the module factory", () => {
    const serviceSource = fs.readFileSync(
      path.join(ACTIVITY_ROOT, "services/ActivityRetentionService.ts"),
      "utf-8",
    );
    const onInitMatch = serviceSource.match(/onModuleInit\s*\([^)]*\)[^{]*\{([\s\S]*?)\n\s*\}/);
    expect(onInitMatch).not.toBeNull();
    expect(onInitMatch![1]).not.toContain("purgeExpired");
    expect(onInitMatch![1]).toContain("ensureUpcomingPartitions");

    const moduleSource = fs.readFileSync(
      path.join(ACTIVITY_ROOT, "nest/activity.module.ts"),
      "utf-8",
    );
    expect(moduleSource).not.toContain("purgeExpired");
  });
});
