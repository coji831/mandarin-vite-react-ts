/**
 * @file apps/backend/src/modules/assistant/__tests__/c17-judge-sample.test.ts
 * @description Pinned fixture for the C17 judge sampling rule (Epic 44 / Story 44-06). The expected buckets were
 *   computed once from `sha256(subjectKey + "\n" + contentId)` and are pinned here, so a change to the hash, the
 *   separator or the threshold fails this test. No clock and no random source is read.
 */
import { describe, it, expect } from "vitest";
import {
  C17_JUDGE_SAMPLE_PERCENT,
  c17CapKey,
  c17CapResetAtEpochSeconds,
  c17SampleBucket,
  c17SubjectKey,
  isC17JudgeSampled,
} from "../types/c17-judge.js";

describe("C17 judge sample rule (Story 44-06)", () => {
  it("samples 10 percent", () => {
    expect(C17_JUDGE_SAMPLE_PERCENT).toBe(10);
  });

  it("pins the bucket of known (subject, contentId) pairs", () => {
    expect(c17SampleBucket("user:user-1", "set-1")).toBe(83);
    expect(c17SampleBucket("user:user-1", "cid-0009")).toBe(3);
    expect(c17SampleBucket("user:user-1", "cid-0034")).toBe(9);
    expect(c17SampleBucket("user:user-1", "cid-0001")).toBe(79);
    expect(c17SampleBucket("guest:guest-hash", "set-9")).toBe(7);
    expect(c17SampleBucket("guest:guest-hash", "cid-0001")).toBe(9);
  });

  it("samples exactly the pinned in-set and out-of-set ids", () => {
    expect(isC17JudgeSampled("user:user-1", "cid-0009")).toBe(true);
    expect(isC17JudgeSampled("user:user-1", "cid-0032")).toBe(true);
    expect(isC17JudgeSampled("user:user-1", "cid-0034")).toBe(true);
    expect(isC17JudgeSampled("user:user-1", "cid-0040")).toBe(true);
    expect(isC17JudgeSampled("user:user-1", "cid-0001")).toBe(false);
    expect(isC17JudgeSampled("user:user-1", "cid-0002")).toBe(false);
    expect(isC17JudgeSampled("user:user-1", "cid-0003")).toBe(false);
    expect(isC17JudgeSampled("guest:guest-hash", "set-9")).toBe(true);
    expect(isC17JudgeSampled("guest:guest-hash", "set-1")).toBe(false);
  });

  it("is deterministic: the same pair always decides the same way", () => {
    const first = isC17JudgeSampled("user:user-1", "cid-0009");
    for (let i = 0; i < 5; i += 1) {
      expect(isC17JudgeSampled("user:user-1", "cid-0009")).toBe(first);
    }
  });

  it("samples 107 of the 1000 fixed ids for one learner, about 10 percent", () => {
    let sampled = 0;
    for (let i = 1; i <= 1000; i += 1) {
      const contentId = `cid-${String(i).padStart(4, "0")}`;
      if (isC17JudgeSampled("user:fixture-user", contentId)) {
        sampled += 1;
      }
    }
    expect(sampled).toBe(107);
    expect(sampled / 1000).toBeGreaterThanOrEqual(0.08);
    expect(sampled / 1000).toBeLessThanOrEqual(0.12);
  });

  it("keys a registered learner and a guest on separate subjects", () => {
    expect(c17SubjectKey({ userId: "user-1", guestKey: "guest-hash" })).toBe("user:user-1");
    expect(c17SubjectKey({ userId: null, guestKey: "guest-hash" })).toBe("guest:guest-hash");
    expect(c17SubjectKey({ userId: null, guestKey: null })).toBeNull();
    expect(c17SubjectKey({ userId: "", guestKey: "" })).toBeNull();
  });
});

describe("C17 judge system cap key (Story 44-06)", () => {
  it("keys the cap by UTC day and expires at the next UTC midnight", () => {
    const now = new Date("2026-12-21T23:30:00.000Z");
    expect(c17CapKey(now)).toBe("c17_judge:calls:2026-12-21");
    expect(c17CapResetAtEpochSeconds(now)).toBe(
      Math.floor(Date.parse("2026-12-22T00:00:00.000Z") / 1000),
    );
  });
});
