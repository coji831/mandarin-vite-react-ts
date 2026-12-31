// @vitest-environment node
/**
 * examSessionStore.test.ts — Epic 46 / Story 46-7. begin sets the deadline, select keeps answers, finish clears the
 * live mock and records a guest attempt only for a guest, reset keeps the guest's session attempts.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { MOCK, SCORE } from "../../__fixtures__/examFixtures";
import { answersFor, useExamSessionStore } from "../examSessionStore";

beforeEach(() => {
  useExamSessionStore.setState({ guestAttempts: [] });
  useExamSessionStore.getState().reset();
});

describe("examSessionStore", () => {
  it("begin stores the mock and a deadline from the time limit", () => {
    useExamSessionStore.getState().begin(MOCK, 1000);
    const s = useExamSessionStore.getState();
    expect(s.mock).toEqual(MOCK);
    expect(s.deadline).toBe(1000 + 120 * 1000);
    expect(s.index).toBe(0);
  });

  it("select keeps answers and answersFor returns them in mock order", () => {
    const { begin, select } = useExamSessionStore.getState();
    begin(MOCK, 0);
    select("i-2", "c");
    select("i-1", "a");
    expect(answersFor(MOCK, useExamSessionStore.getState().answers)).toEqual([
      { itemId: "i-1", optionId: "a" },
      { itemId: "i-2", optionId: "c" },
    ]);
  });

  it("finish for a guest records a session attempt; for a user it does not", () => {
    const { begin, finish } = useExamSessionStore.getState();
    begin(MOCK, 0);
    finish(SCORE, "2026-12-22T00:00:00.000Z", true);
    expect(useExamSessionStore.getState().guestAttempts).toEqual([
      { part: "reading", score: 1, total: 2, completedAt: "2026-12-22T00:00:00.000Z" },
    ]);
    expect(useExamSessionStore.getState().mock).toBeNull();
    finish(SCORE, "2026-12-22T00:01:00.000Z", false);
    expect(useExamSessionStore.getState().guestAttempts).toHaveLength(1);
  });

  it("reset clears the mock and score but keeps guest attempts", () => {
    const { begin, finish, reset } = useExamSessionStore.getState();
    begin(MOCK, 0);
    finish(SCORE, "2026-12-22T00:00:00.000Z", true);
    reset();
    const s = useExamSessionStore.getState();
    expect(s.score).toBeNull();
    expect(s.guestAttempts).toHaveLength(1);
  });
});
