/**
 * @file apps/backend/src/modules/speaking-guardrail/__tests__/SpeakingGuardrailService.test.ts
 * @description Service tests (Epic 37 / Story 37-2): UTC ISO-week grouping across
 * a week boundary with a pinned clock, idempotent log replay, target bounds and
 * the status shape.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from "vitest";
import type { ActivityEventInput } from "@mandarin/shared-types";
import { SpeakingGuardrailService } from "../services/SpeakingGuardrailService.js";
import type { SpeakingGuardrailRepository } from "../repositories/SpeakingGuardrailRepository.js";
import { SpeakingValidationError, type SpeakingLogRecord } from "../types/index.js";

/** In-memory repository honouring the `(userId, clientLogId)` unique key. */
function makeRepository() {
  const repoNudges = new Set<string>();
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
    nudges: repoNudges,
    createNudge: vi.fn(async function (this: unknown, userId: string, kind: string, key: string) {
      const id = `${userId}|${kind}|${key}`;
      if (repoNudges.has(id)) return false;
      repoNudges.add(id);
      return true;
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
  let record: Mock<(userId: string, event: ActivityEventInput) => void>;
  let getTrack: Mock<(userId: string) => Promise<string | null>>;
  let hasActivityBetween: Mock<(userId: string, from: Date, to: Date) => Promise<boolean>>;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-14T08:00:00.000Z")); // Monday, 2026-W51
    repo = makeRepository();
    record = vi.fn<(userId: string, event: ActivityEventInput) => void>();
    getTrack = vi.fn<(userId: string) => Promise<string | null>>(async () => "standard_hsk");
    hasActivityBetween = vi.fn<(userId: string, from: Date, to: Date) => Promise<boolean>>(
      async () => true,
    );
    service = new SpeakingGuardrailService(repo as unknown as SpeakingGuardrailRepository, {
      learnerTrack: { getTrack },
      activity: { record },
      learningActivity: { hasActivityBetween },
    });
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
    it("maps no override to the 60 floor", async () => {
      expect(await service.getTarget("u1")).toBe(60);
    });

    it("keeps a stored 120 as 120", async () => {
      repo.findTargetMinutes.mockResolvedValueOnce(120);
      expect(await service.getTarget("u1")).toBe(120);
    });

    it("stores an override inside 60..1200", async () => {
      expect(await service.setTarget("u1", { targetMinutes: 300 })).toBe(300);
      expect(await service.getTarget("u1")).toBe(300);
      await expect(service.setTarget("u1", { targetMinutes: 60 })).resolves.toBe(60);
      await expect(service.setTarget("u1", { targetMinutes: 1200 })).resolves.toBe(1200);
    });

    it.each([59, 1201, 0, -5, 150.5, Number.NaN])("rejects %s", async (value) => {
      await expect(service.setTarget("u1", { targetMinutes: value })).rejects.toBeInstanceOf(
        SpeakingValidationError,
      );
      expect(repo.upsertTargetMinutes).not.toHaveBeenCalled();
    });
  });

  it("status returns minutes, target, flags and tutor links", async () => {
    await log("a", "2026-12-14T07:00:00.000Z", 40);
    await service.setTarget("u1", { targetMinutes: 200 });

    const status = await service.getStatus("u1");

    expect(status).toMatchObject({
      isoWeekKey: "2026-W51",
      weekMinutes: 40,
      targetMinutes: 200,
      consecutiveZeroWeeks: 8,
      guardrailActive: true,
      belowPace: false,
      paceMinutes: 29, // Monday: round(200 * 1 / 7)
    });
    expect(status.tutorLinks.map((l) => l.id)).toEqual(["italki", "preply"]);
  });

  describe("activity events", () => {
    it("emits speaking_session_logged once with the exact payload, not on a replay", async () => {
      await log("e1", "2026-12-14T07:00:00.000Z", 25);
      await log("e1", "2026-12-14T07:00:00.000Z", 25);
      expect(record).toHaveBeenCalledTimes(1);
      expect(record).toHaveBeenCalledWith("u1", {
        type: "speaking_session_logged",
        payload: { minutes: 25 },
      });
    });

    it("does not emit when the insert lost a unique-key race", async () => {
      repo.findByClientLogId.mockResolvedValueOnce(null).mockResolvedValueOnce({
        id: "w",
        userId: "u1",
        sessionType: "external",
        minutes: 10,
        completedAt: new Date("2026-12-14T07:00:00.000Z"),
        isoWeekKey: "2026-W51",
        clientLogId: "r",
      });
      repo.createLog.mockResolvedValueOnce(null as never);
      await log("r", "2026-12-14T07:00:00.000Z", 10);
      expect(record).not.toHaveBeenCalled();
    });
  });

  describe("zero-output flag", () => {
    // Monday 2026-W51; the two completed weeks are 2026-W49 and 2026-W50.
    it("flags two zero weeks with SRS/reading activity and emits once across repeated GETs", async () => {
      const first = await service.getStatus("u1");
      expect(first).toMatchObject({ consecutiveZeroWeeks: 8, guardrailActive: true });
      await service.getStatus("u1");
      await service.getStatus("u1");

      expect(record).toHaveBeenCalledTimes(1);
      expect(record).toHaveBeenCalledWith("u1", {
        type: "speaking_zero_output_flagged",
        payload: { consecutiveZeroWeeks: 8 },
      });
      expect(repo.createNudge).toHaveBeenCalledWith("u1", "zero_output", "2026-W51");
      expect(hasActivityBetween).toHaveBeenCalledWith(
        "u1",
        new Date("2026-10-19T00:00:00.000Z"),
        new Date("2026-12-14T00:00:00.000Z"),
      );
    });

    it("counts exactly two weeks when week three back has minutes", async () => {
      await log("old", "2026-11-25T10:00:00.000Z", 30); // 2026-W48
      record.mockClear();
      const status = await service.getStatus("u1");
      expect(status.consecutiveZeroWeeks).toBe(2);
      expect(record).toHaveBeenCalledWith("u1", {
        type: "speaking_zero_output_flagged",
        payload: { consecutiveZeroWeeks: 2 },
      });
    });

    it("does not flag when either completed week has spoken minutes", async () => {
      await log("last", "2026-12-08T10:00:00.000Z", 15); // 2026-W50
      record.mockClear();
      const status = await service.getStatus("u1");
      expect(status).toMatchObject({ consecutiveZeroWeeks: 0, guardrailActive: false });
      expect(repo.createNudge).not.toHaveBeenCalledWith("u1", "zero_output", expect.anything());
      expect(record).not.toHaveBeenCalled();
    });

    it("does not flag a learner with no SRS or reading activity", async () => {
      hasActivityBetween.mockResolvedValue(false);
      const status = await service.getStatus("u1");
      expect(status).toMatchObject({ consecutiveZeroWeeks: 0, guardrailActive: false });
      expect(record).not.toHaveBeenCalled();
    });

    it("raises again in a later week (once per week)", async () => {
      await service.getStatus("u1");
      vi.setSystemTime(new Date("2026-12-21T08:00:00.000Z")); // 2026-W52
      await service.getStatus("u1");
      expect(record).toHaveBeenCalledTimes(2);
    });
  });

  describe("below-pace", () => {
    const target = 140; // pace = 140 * weekday / 7 = 20 * weekday

    beforeEach(async () => {
      hasActivityBetween.mockResolvedValue(false); // isolate from the zero flag
      await service.setTarget("u1", { targetMinutes: target });
    });

    it("is off on Tuesday UTC, on from Wednesday UTC", async () => {
      vi.setSystemTime(new Date("2026-12-15T23:59:00.000Z")); // Tuesday
      expect(await service.getStatus("u1")).toMatchObject({ belowPace: false, paceMinutes: 40 });
      vi.setSystemTime(new Date("2026-12-16T00:00:00.000Z")); // Wednesday
      expect(await service.getStatus("u1")).toMatchObject({ belowPace: true, paceMinutes: 60 });
    });

    it("is off once the week minutes reach the pace", async () => {
      await log("p", "2026-12-14T07:00:00.000Z", 60);
      vi.setSystemTime(new Date("2026-12-16T10:00:00.000Z"));
      expect((await service.getStatus("u1")).belowPace).toBe(false);
    });

    it("on Sunday UTC the pace is the full target", async () => {
      vi.setSystemTime(new Date("2026-12-20T10:00:00.000Z"));
      expect(await service.getStatus("u1")).toMatchObject({ belowPace: true, paceMinutes: 140 });
    });

    it("inserts the nudge once per week and emits no event", async () => {
      vi.setSystemTime(new Date("2026-12-16T10:00:00.000Z"));
      await service.getStatus("u1");
      await service.getStatus("u1");
      expect(repo.nudges).toEqual(new Set(["u1|below_pace|2026-W51"]));
      expect(record).not.toHaveBeenCalled();
    });
  });

  describe("track eligibility and no gating", () => {
    it.each([["fast_casual"], [null]])("raises no nudge for track %s", async (track) => {
      getTrack.mockResolvedValue(track);
      vi.setSystemTime(new Date("2026-12-20T10:00:00.000Z"));
      const status = await service.getStatus("u1");

      expect(getTrack).toHaveBeenCalledWith("u1");
      expect(status).toMatchObject({
        guardrailActive: false,
        belowPace: false,
        consecutiveZeroWeeks: 0,
        paceMinutes: 0,
      });
      expect(status.targetMinutes).toBe(60);
      expect(repo.createNudge).not.toHaveBeenCalled();
      expect(record).not.toHaveBeenCalled();
    });

    it("keeps guardrailActive and belowPace out of routes and tiers (AC8)", async () => {
      const here = dirname(fileURLToPath(import.meta.url));
      const sources = [
        "../nest/speaking-guardrail-nest.controller.ts",
        "../services/SpeakingGuardrailService.ts",
      ].map((file) => readFileSync(resolve(here, file), "utf8"));
      for (const source of sources) {
        expect(source).not.toMatch(/ForbiddenException|HttpStatus\.FORBIDDEN|status\(403\)/);
        expect(source).not.toMatch(
          /(if|\?)[^\n]*(guardrailActive|belowPace)[^\n]*(throw|redirect)/,
        );
      }
    });
  });
});
