/**
 * @file apps/backend/src/modules/review/services/__tests__/srs-fitting-batch.test.ts
 * @description Epic 45 / Story 45-05: batch driver for the fitting job. Covers the candidate floor
 *   and window, continuation past a per-user failure, and delegation of cadence to fitUserIfDue.
 *   Pure fakes; no DB, no wall clock.
 */
import { describe, it, expect, vi } from "vitest";
import { runFitBatch, type FitCandidateReader, type UserFitter } from "../srs-fitting-batch.js";
import { MIN_REVIEWS_FOR_FIT, REVIEW_RATING_EVENT, harvestCutoff } from "../srs-fitting.js";

const NOW = new Date("2026-12-21T12:00:00.000Z");
const TTL_MONTHS = 24;

function makeCandidates(userIds: string[]) {
  return {
    listUserIdsWithEventCountSince: vi.fn().mockResolvedValue(userIds),
  } satisfies FitCandidateReader;
}

describe("runFitBatch (Story 45-05 batch driver)", () => {
  it("queries candidates with the review_rating type, the TTL window and the 2000-review floor", async () => {
    const candidates = makeCandidates([]);
    const fitter: UserFitter = { fitUserIfDue: vi.fn() };

    const summary = await runFitBatch({ candidates, fitter, now: NOW, ttlMonths: TTL_MONTHS });

    expect(MIN_REVIEWS_FOR_FIT).toBe(2000);
    expect(candidates.listUserIdsWithEventCountSince).toHaveBeenCalledWith(
      REVIEW_RATING_EVENT,
      harvestCutoff(NOW, TTL_MONTHS),
      2000,
    );
    expect(summary).toEqual({
      candidates: 0,
      fitted: 0,
      notDue: 0,
      rejected: 0,
      failed: 0,
    });
    expect(fitter.fitUserIfDue).not.toHaveBeenCalled();
  });

  it("delegates every cadence decision to fitUserIfDue and tallies each status", async () => {
    const candidates = makeCandidates(["u-fit", "u-due", "u-reject"]);
    const outcomes: Record<string, Awaited<ReturnType<UserFitter["fitUserIfDue"]>>> = {
      "u-fit": { status: "fitted", reviewCount: 2000, fittedAt: NOW },
      "u-due": { status: "not-due", reviewCount: 450 },
      "u-reject": { status: "rejected", reviewCount: 500, reason: "bad weights" },
    };
    const fitter: UserFitter = {
      fitUserIfDue: vi.fn(async (userId: string) => outcomes[userId]),
    };

    const summary = await runFitBatch({ candidates, fitter, now: NOW, ttlMonths: TTL_MONTHS });

    expect(fitter.fitUserIfDue).toHaveBeenCalledTimes(3);
    expect(fitter.fitUserIfDue).toHaveBeenCalledWith("u-fit", NOW);
    expect(fitter.fitUserIfDue).toHaveBeenCalledWith("u-due", NOW);
    expect(fitter.fitUserIfDue).toHaveBeenCalledWith("u-reject", NOW);
    expect(summary).toEqual({
      candidates: 3,
      fitted: 1,
      notDue: 1,
      rejected: 1,
      failed: 0,
    });
  });

  it("continues past a per-user failure and counts it", async () => {
    const candidates = makeCandidates(["u-broken", "u-ok"]);
    const fitter: UserFitter = {
      fitUserIfDue: vi.fn(async (userId: string) => {
        if (userId === "u-broken") {
          throw new Error("connection reset");
        }
        return { status: "fitted", reviewCount: 2000, fittedAt: NOW } as const;
      }),
    };
    const log = vi.fn();

    const summary = await runFitBatch({
      candidates,
      fitter,
      now: NOW,
      ttlMonths: TTL_MONTHS,
      log,
    });

    expect(fitter.fitUserIfDue).toHaveBeenCalledTimes(2);
    expect(summary.failed).toBe(1);
    expect(summary.fitted).toBe(1);
    expect(log).toHaveBeenCalledWith("user u-broken: failed (connection reset)");
    expect(log).toHaveBeenCalledWith(
      "fit batch done: candidates 2, fitted 1, not-due 0, rejected 0, failed 1",
    );
  });

  it("does not add its own cadence check: a rejected outcome from the fitter (below floor) is only tallied", async () => {
    const candidates = makeCandidates(["u-edge"]);
    const fitter: UserFitter = {
      fitUserIfDue: vi.fn(
        async () =>
          ({
            status: "rejected",
            reviewCount: 1999,
            reason: "NotEnoughData: 1999 review_rating events, floor is 2000",
          }) as const,
      ),
    };

    const summary = await runFitBatch({ candidates, fitter, now: NOW, ttlMonths: TTL_MONTHS });

    expect(summary.rejected).toBe(1);
    expect(summary.fitted).toBe(0);
    expect(fitter.fitUserIfDue).toHaveBeenCalledTimes(1);
  });

  it("propagates a candidate-read failure rather than silently fitting nobody", async () => {
    const candidates: FitCandidateReader = {
      listUserIdsWithEventCountSince: vi.fn().mockRejectedValue(new Error("db down")),
    };
    const fitter: UserFitter = { fitUserIfDue: vi.fn() };

    await expect(
      runFitBatch({ candidates, fitter, now: NOW, ttlMonths: TTL_MONTHS }),
    ).rejects.toThrow("db down");
    expect(fitter.fitUserIfDue).not.toHaveBeenCalled();
  });
});
