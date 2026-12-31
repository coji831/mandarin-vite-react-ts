/**
 * @file features/grammar/hooks/__tests__/useHskGrammarLevel.test.ts
 * @description The HSK grammar page's level: it starts from the HSK goal (HSK 1 when none is set), and a level the
 * learner picks wins over the goal. The goal hook is mocked so the level logic is tested alone.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { HskGoalLevel } from "@mandarin/shared-types";
import { useHskGoal } from "features/hsk";
import { useHskGrammarLevel } from "../useHskGrammarLevel";

vi.mock("features/hsk", () => ({
  DEFAULT_HSK_LEVEL: 1,
  useHskGoal: vi.fn(),
}));

function mockGoal(level: HskGoalLevel | null) {
  vi.mocked(useHskGoal).mockReturnValue({
    level,
    save: vi.fn(),
    status: "ready",
  } as unknown as ReturnType<typeof useHskGoal>);
}

describe("useHskGrammarLevel", () => {
  beforeEach(() => {
    vi.mocked(useHskGoal).mockReset();
  });

  it("starts from HSK 1 when no goal is set", () => {
    mockGoal(null);
    const { result } = renderHook(() => useHskGrammarLevel(true));
    expect(result.current.level).toBe(1);
  });

  it("starts from the goal level", () => {
    mockGoal(2);
    const { result } = renderHook(() => useHskGrammarLevel(true));
    expect(result.current.level).toBe(2);
  });

  it("shows the level the learner picked over the goal", () => {
    mockGoal(2);
    const { result } = renderHook(() => useHskGrammarLevel(false));
    act(() => result.current.pickLevel(1));
    expect(result.current.level).toBe(1);
  });
});
