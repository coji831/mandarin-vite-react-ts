/**
 * examSessionStore.test.ts — Epic 46 / Story 46-7; whole mock Epic 55 / Story 55-12. The deadline comes from the
 * start response's timeLimitSeconds (1200); a guest's finished mock records one attempt per part; a user's does not;
 * reset clears the mock and score but keeps the guest's session attempts.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { MOCK, SCORE } from "../../__fixtures__/examFixtures";
import { answersFor, useExamSessionStore } from "../examSessionStore";

beforeEach(() => {
  useExamSessionStore.setState({ guestAttempts: [] });
  useExamSessionStore.getState().reset();
});

describe("examSessionStore", () => {
  it("begin stores the mock and a deadline from timeLimitSeconds", () => {
    useExamSessionStore.getState().begin(MOCK, 1000);
    const s = useExamSessionStore.getState();
    expect(s.mock).toEqual(MOCK);
    expect(s.deadline).toBe(1000 + 1200 * 1000);
    expect(s.index).toBe(0);
  });

  it("finish for a guest records one session attempt per part", () => {
    useExamSessionStore.getState().begin(MOCK, 0);
    useExamSessionStore.getState().finish(SCORE, "2026-12-22T00:00:00.000Z", true);
    expect(useExamSessionStore.getState().guestAttempts).toEqual([
      { part: "listening", score: 1, total: 1, completedAt: "2026-12-22T00:00:00.000Z" },
      { part: "reading", score: 0, total: 1, completedAt: "2026-12-22T00:00:00.000Z" },
    ]);
  });

  it("finish for a user records no session attempt", () => {
    useExamSessionStore.getState().begin(MOCK, 0);
    useExamSessionStore.getState().finish(SCORE, "2026-12-22T00:00:00.000Z", false);
    expect(useExamSessionStore.getState().guestAttempts).toEqual([]);
    expect(useExamSessionStore.getState().mock).toBeNull();
  });

  it("reset clears the mock and score but keeps guest attempts", () => {
    useExamSessionStore.getState().begin(MOCK, 0);
    useExamSessionStore.getState().finish(SCORE, "2026-12-22T00:00:00.000Z", true);
    useExamSessionStore.getState().begin(MOCK, 0);
    useExamSessionStore.getState().reset();
    const s = useExamSessionStore.getState();
    expect(s.score).toBeNull();
    expect(s.mock).toBeNull();
    expect(s.guestAttempts).toHaveLength(2);
  });

  it("answersFor keeps only answered items, in mock order", () => {
    expect(answersFor(MOCK, { "i-2": "a", "i-1": "c" })).toEqual([
      { itemId: "i-1", optionId: "c" },
      { itemId: "i-2", optionId: "a" },
    ]);
  });
});
