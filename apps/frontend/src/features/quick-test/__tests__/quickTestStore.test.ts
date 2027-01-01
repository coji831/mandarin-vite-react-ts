/**
 * quickTestStore.test.ts — Epic 55 / Story 55-14. A new test starts with no answers, no result and step one; a guest
 * completes without a result. Nothing is written to the device.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { useQuickTestStore } from "../stores/quickTestStore";

const QUESTIONS = [
  { id: "q1", position: 1, chinese: "茶", pinyin: "chá", options: [{ id: "a", meaning: "tea" }] },
];

beforeEach(() => useQuickTestStore.getState().reset());

describe("quickTestStore", () => {
  it("start loads the questions and clears any earlier progress", () => {
    const s = useQuickTestStore.getState();
    s.select("q1", "a");
    s.complete({ submitId: "x", total: 1, markedWordIds: [] });
    useQuickTestStore.getState().start(QUESTIONS);
    const next = useQuickTestStore.getState();
    expect(next.questions).toEqual(QUESTIONS);
    expect(next.answers).toEqual({});
    expect(next.completed).toBe(false);
    expect(next.result).toBeNull();
    expect(next.index).toBe(0);
  });

  it("select records one answer per question", () => {
    useQuickTestStore.getState().start(QUESTIONS);
    useQuickTestStore.getState().select("q1", "a");
    expect(useQuickTestStore.getState().answers).toEqual({ q1: "a" });
  });

  it("a guest completes with no result", () => {
    useQuickTestStore.getState().start(QUESTIONS);
    useQuickTestStore.getState().complete(null);
    expect(useQuickTestStore.getState().completed).toBe(true);
    expect(useQuickTestStore.getState().result).toBeNull();
  });
});
