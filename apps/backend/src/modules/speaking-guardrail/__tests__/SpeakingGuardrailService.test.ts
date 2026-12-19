/**
 * @file apps/backend/src/modules/speaking-guardrail/__tests__/SpeakingGuardrailService.test.ts
 * @description Service tests (Epic 37 / Story 37-2): UTC ISO-week grouping across
 * a week boundary with a pinned clock, idempotent log replay, target bounds and
 * the status shape.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { SpeakingGuardrailService } from "../services/SpeakingGuardrailService.js";
import type { SpeakingGuardrailRepository } from "../repositories/SpeakingGuardrailRepository.js";
import { SpeakingValidationError, type SpeakingLogRecord } from "../types/index.js";

/** In-memory repository honouring the `(userId, clientLogId)` unique key. */
function makeRepository() {
  const rows: SpeakingLogRecord[] = [];
  let target: number | null = null;
  const repo = {
    rows,
    sumMinutesForWeek: vi.fn(async (userId: string, key: string) =>
      rows
        .filter((r) => r.userId === userId && r.isoWeekKey === key)
        .reduce((sum, r) => sum + r.minutes, 0),
    ),
    findByClientLogId: vi.fn(
      async (userId: string, id: string) =>
        rows.find((r) => r.userId === userId && r.clientLogId === id) ?? null,
    ),
    createLog: vi.fn(async (input: Omit<SpeakingLogRecord, "id">) => {
      const row = { ...input, id: `row-${rows.length + 1}` };
      rows.push(row);
      return row;
    }),
    findTargetMinutes: vi.fn(async () => target),
    upsertTargetMinutes: vi.fn(async (_u: string, minutes: number) => {
      target = minutes;
      return minutes;
    }),
  };
  return repo;
}

describe("SpeakingGuardrailService (Epic 37 / Story 37-2)", () => {
  let repo: ReturnType<typeof makeRepository>;
  let service: SpeakingGuardrailService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-14T08:00:00.000Z")); // Monday, 2026-W51
    repo = makeRepository();
    service = new SpeakingGuardrailService(repo as unknown as SpeakingGuardrailRepository);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const log = (clientLogId: string, completedAt: string, minutes = 15) =>
    service.log("u1", {
      clientLogId,
      sessionType: "external",
      durationMinutes: minutes,
      completedAt: new Date(completedAt),
    });

  it("groups by UTC ISO week across the Sunday/Monday boundary", async () => {
    const sunday = await log("a", "2026-12-13T23:59:59.000Z", 30); // 2026-W50
    const monday = await log("b", "2026-12-14T00:00:00.000Z", 45); // 2026-W51

    expect(sunday.isoWeekKey).toBe("2026-W50");
    expect(monday.isoWeekKey).toBe("2026-W51");
    expect(await service.getWeeklyMinutes("u1", "2026-W50")).toBe(30);
    expect(await service.getWeeklyMinutes("u1", "2026-W51")).toBe(45);
  });

  it("follows the ISO year at the year boundary", async () => {
    const row = await log("c", "2026-12-31T10:00:00.000Z"); // Thursday -> 2026-W53
    const next = await log("d", "2027-01-03T10:00:00.000Z"); // Sunday still 2026-W53
    expect(row.isoWeekKey).toBe("2026-W53");
    expect(next.isoWeekKey).toBe("2026-W53");
  });

  it("status follows the pinned clock across the week boundary", async () => {
    await log("a", "2026-12-13T12:00:00.000Z", 30);
    vi.setSystemTime(new Date("2026-12-13T23:59:00.000Z"));
    expect((await service.getStatus("u1")).weekMinutes).toBe(30);
    vi.setSystemTime(new Date("2026-12-14T00:01:00.000Z"));
    const status = await service.getStatus("u1");
    expect(status.isoWeekKey).toBe("2026-W51");
    expect(status.weekMinutes).toBe(0);
  });

  it("ignores any client-supplied week key (server computes it)", async () => {
    const row = await service.log("u1", {
      clientLogId: "x",
      sessionType: "external",
      durationMinutes: 10,
      completedAt: new Date("2026-12-14T09:00:00.000Z"),
      isoWeekKey: "1999-W01",
    } as never);
    expect(row.isoWeekKey).toBe("2026-W51");
  });

  it("is idempotent on clientLogId: a replay returns the first row, no second insert", async () => {
    const first = await log("same", "2026-12-14T07:00:00.000Z", 20);
    const replay = await log("same", "2026-12-14T07:30:00.000Z", 99);

    expect(first.replayed).toBe(false);
    expect(replay).toEqual({ ...first, replayed: true });
    expect(repo.rows).toHaveLength(1);
    expect(repo.createLog).toHaveBeenCalledTimes(1);
  });

  it("returns the winner when the insert loses a unique-key race", async () => {
    const winner: SpeakingLogRecord = {
      id: "w",
      userId: "u1",
      sessionType: "external",
      minutes: 10,
      completedAt: new Date("2026-12-14T07:00:00.000Z"),
      isoWeekKey: "2026-W51",
      clientLogId: "race",
    };
    repo.findByClientLogId.mockResolvedValueOnce(null).mockResolvedValueOnce(winner);
    repo.createLog.mockResolvedValueOnce(null as never);

    const result = await log("race", "2026-12-14T07:00:00.000Z", 10);
    expect(result.id).toBe("w");
    expect(result.replayed).toBe(true);
  });

  it("scopes idempotency per user", async () => {
    await log("same", "2026-12-14T07:00:00.000Z");
    const other = await service.log("u2", {
      clientLogId: "same",
      sessionType: "external",
      durationMinutes: 15,
      completedAt: new Date("2026-12-14T07:00:00.000Z"),
    });
    expect(other.replayed).toBe(false);
    expect(repo.rows).toHaveLength(2);
  });

  describe("target", () => {
    it("maps no override to the 120 floor", async () => {
      expect(await service.getTarget("u1")).toBe(120);
    });

    it("stores an override inside 120..1200", async () => {
      expect(await service.setTarget("u1", { targetMinutes: 300 })).toBe(300);
      expect(await service.getTarget("u1")).toBe(300);
      await expect(service.setTarget("u1", { targetMinutes: 120 })).resolves.toBe(120);
      await expect(service.setTarget("u1", { targetMinutes: 1200 })).resolves.toBe(1200);
    });

    it.each([119, 1201, 0, -5, 150.5, Number.NaN])("rejects %s", async (value) => {
      await expect(service.setTarget("u1", { targetMinutes: value })).rejects.toBeInstanceOf(
        SpeakingValidationError,
      );
      expect(repo.upsertTargetMinutes).not.toHaveBeenCalled();
    });
  });

  it("status returns minutes, target, stubbed flags and tutor links", async () => {
    await log("a", "2026-12-14T07:00:00.000Z", 40);
    await service.setTarget("u1", { targetMinutes: 200 });

    const status = await service.getStatus("u1");

    expect(status).toMatchObject({
      isoWeekKey: "2026-W51",
      weekMinutes: 40,
      targetMinutes: 200,
      consecutiveZeroWeeks: 0,
      guardrailActive: false,
      belowPace: false,
      paceMinutes: 0,
    });
    expect(status.tutorLinks.map((l) => l.id)).toEqual(["italki", "preply"]);
  });
});
