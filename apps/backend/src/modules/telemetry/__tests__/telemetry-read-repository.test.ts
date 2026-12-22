/**
 * @file apps/backend/src/modules/telemetry/__tests__/telemetry-read-repository.test.ts
 * @description Unit tests for the Epic 47 / Story 47-3 read adapters (`TelemetryReadRepository`).
 *   A fake Prisma client captures each `$queryRaw` call, so the tests check the generated SQL and
 *   the bound values: the registered-only guard, the half-open window, the type allow-list, the
 *   withdrawn names and the read-only statement shape. Row-level behaviour runs in
 *   `tests/integration/telemetry-read-adapters.test.ts`.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Prisma } from "@prisma/client";
import { TelemetryReadRepository } from "../repositories/TelemetryReadRepository.js";

const WINDOW_FROM = new Date("2026-01-08T00:00:00.000Z");
const WINDOW_TO = new Date("2026-01-15T00:00:00.000Z");
const WINDOW = { from: WINDOW_FROM, to: WINDOW_TO };
const ALL = { kind: "all" } as const;
const WITHDRAWN_PREFERENCE_TYPE = "track_preference_selected";
const WITHDRAWN_INTENT_TYPE = "track_switch_intent";

const mocks = vi.hoisted(() => ({
  queryRaw: vi.fn(),
}));

const fakeClient = { $queryRaw: mocks.queryRaw };

vi.mock("../../../shared/infrastructure/database/client.js", () => ({
  prisma: { $queryRaw: mocks.queryRaw },
}));

/** Returns the captured Prisma.Sql object of the nth `$queryRaw` call. */
function capturedSql(callIndex = 0): Prisma.Sql {
  return mocks.queryRaw.mock.calls[callIndex][0] as Prisma.Sql;
}

describe("TelemetryReadRepository (Epic 47 / Story 47-3)", () => {
  let repository: TelemetryReadRepository;

  beforeEach(() => {
    mocks.queryRaw.mockReset().mockResolvedValue([]);
    repository = new TelemetryReadRepository(fakeClient as never);
  });

  describe("listActivityEvents", () => {
    it("guards every read with a registered-User join so guest rows are excluded", async () => {
      await repository.listActivityEvents({ window: WINDOW, scope: ALL });

      const sql = capturedSql();
      expect(sql.sql).toContain('EXISTS (SELECT 1 FROM "User" u WHERE u."id" = e."userId")');
    });

    it("applies the half-open window on createdAt", async () => {
      await repository.listActivityEvents({ window: WINDOW, scope: ALL });

      const sql = capturedSql();
      expect(sql.sql).toContain('e."createdAt" >= ');
      expect(sql.sql).toContain('e."createdAt" < ');
      expect(sql.values).toEqual(expect.arrayContaining([WINDOW_FROM, WINDOW_TO]));
    });

    it("binds the type list as parameters when types are given", async () => {
      await repository.listActivityEvents({
        window: WINDOW,
        scope: ALL,
        types: ["account_registered", "review_rating"],
      });

      const sql = capturedSql();
      expect(sql.sql).toContain('e."type" IN (');
      expect(sql.values).toEqual(expect.arrayContaining(["account_registered", "review_rating"]));
    });

    it("binds userId as a parameter when a learner is given", async () => {
      await repository.listActivityEvents({
        window: WINDOW,
        scope: { kind: "user", userId: "learner-1" },
      });

      const sql = capturedSql();
      expect(sql.sql).toContain('e."userId" = ');
      expect(sql.values).toContain("learner-1");
    });

    it("returns [] without a query when the type list is empty", async () => {
      const rows = await repository.listActivityEvents({ window: WINDOW, scope: ALL, types: [] });

      expect(rows).toEqual([]);
      expect(mocks.queryRaw).not.toHaveBeenCalled();
    });

    it("rejects the withdrawn names before any query runs", async () => {
      await expect(
        repository.listActivityEvents({
          window: WINDOW,
          scope: ALL,
          types: [WITHDRAWN_PREFERENCE_TYPE] as never,
        }),
      ).rejects.toThrow('Failed to load telemetry events: "track_preference_selected"');
      await expect(
        repository.listActivityEvents({
          window: WINDOW,
          scope: ALL,
          types: [WITHDRAWN_INTENT_TYPE] as never,
        }),
      ).rejects.toThrow('Failed to load telemetry events: "track_switch_intent"');
      expect(mocks.queryRaw).not.toHaveBeenCalled();
    });

    it("rejects an inverted or invalid window", async () => {
      await expect(
        repository.listActivityEvents({ window: { from: WINDOW_TO, to: WINDOW_FROM }, scope: ALL }),
      ).rejects.toThrow("window must be a valid range");
      await expect(
        repository.listActivityEvents({
          window: { from: new Date("not a date"), to: WINDOW_TO },
          scope: ALL,
        }),
      ).rejects.toThrow("window must be a valid range");
      expect(mocks.queryRaw).not.toHaveBeenCalled();
    });

    it("rejects an empty userId", async () => {
      await expect(
        repository.listActivityEvents({ window: WINDOW, scope: { kind: "user", userId: "" } }),
      ).rejects.toThrow("userId must be a non-empty string");
    });

    it("maps raw rows to typed ActivityEvent read rows", async () => {
      const createdAt = new Date("2026-01-09T12:00:00.000Z");
      mocks.queryRaw.mockResolvedValue([
        { id: "evt-1", type: "account_registered", userId: "u-1", payload: { a: 1 }, createdAt },
      ]);

      const rows = await repository.listActivityEvents({ window: WINDOW, scope: ALL });

      expect(rows).toEqual([
        { id: "evt-1", type: "account_registered", userId: "u-1", payload: { a: 1 }, createdAt },
      ]);
    });

    it("issues only SELECT statements", async () => {
      await repository.listActivityEvents({ window: WINDOW, scope: ALL, types: ["review_rating"] });

      const text = capturedSql().sql.trimStart().toUpperCase();
      expect(text.startsWith("SELECT")).toBe(true);
      expect(/\b(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE)\b/.test(text)).toBe(false);
    });
  });

  describe("listPathTransitions", () => {
    it("guards every read with a registered-User join on user_id", async () => {
      await repository.listPathTransitions({ window: WINDOW, scope: ALL });

      const sql = capturedSql();
      expect(sql.sql).toContain('EXISTS (SELECT 1 FROM "User" u WHERE u."id" = p."user_id")');
    });

    it("applies the half-open window on triggered_at and binds userId when given", async () => {
      await repository.listPathTransitions({
        window: WINDOW,
        scope: { kind: "user", userId: "learner-2" },
      });

      const sql = capturedSql();
      expect(sql.sql).toContain('p."triggered_at" >= ');
      expect(sql.sql).toContain('p."triggered_at" < ');
      expect(sql.sql).toContain('p."user_id" = ');
      expect(sql.values).toEqual(expect.arrayContaining([WINDOW_FROM, WINDOW_TO, "learner-2"]));
    });

    it("maps raw rows to typed PathTransition read rows", async () => {
      const triggeredAt = new Date("2026-01-10T08:00:00.000Z");
      const confirmedAt = null;
      mocks.queryRaw.mockResolvedValue([
        {
          transition_id: "t-1",
          user_id: "u-1",
          from_track: "fast_casual",
          to_track: "standard_hsk",
          target_hsk_level: 2,
          triggered_at: triggeredAt,
          confirmed_at: confirmedAt,
        },
      ]);

      const rows = await repository.listPathTransitions({ window: WINDOW, scope: ALL });

      expect(rows).toEqual([
        {
          transitionId: "t-1",
          userId: "u-1",
          fromTrack: "fast_casual",
          toTrack: "standard_hsk",
          targetHskLevel: 2,
          triggeredAt,
          confirmedAt: null,
        },
      ]);
    });

    it("rejects an inverted window and issues only SELECT statements", async () => {
      await expect(
        repository.listPathTransitions({
          window: { from: WINDOW_TO, to: WINDOW_FROM },
          scope: ALL,
        }),
      ).rejects.toThrow("window must be a valid range");

      await repository.listPathTransitions({ window: WINDOW, scope: ALL });
      const text = capturedSql().sql.trimStart().toUpperCase();
      expect(text.startsWith("SELECT")).toBe(true);
      expect(/\b(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE)\b/.test(text)).toBe(false);
    });
  });
});
