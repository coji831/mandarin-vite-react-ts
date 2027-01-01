/**
 * useGrammarByLevel.test.tsx — Epic 55 / Story 55-10. The HSK grammar page loads one level's patterns through the
 * service: a loaded level is ready, a failed load is failed and retry loads it again, and a browser with no connection
 * reports offline without a request.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import type { HskGoalLevel } from "@mandarin/shared-types";
import { useGrammarByLevel } from "../useGrammarByLevel";
import { grammarService } from "../../services/grammarService";
import type { GrammarPatternData } from "../../types";

const PATTERN: GrammarPatternData = {
  id: "gr_0005",
  name: "吗",
  structure: "S + 吗?",
  phase: 2,
  hskLevel: 1,
  exampleCount: 1,
};

beforeEach(() => {
  vi.spyOn(grammarService, "loadPatterns").mockResolvedValue([PATTERN]);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useGrammarByLevel", () => {
  it("loads the patterns of the requested level and reports ready", async () => {
    const { result } = renderHook(() => useGrammarByLevel(1));

    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("ready"));

    expect(grammarService.loadPatterns).toHaveBeenCalledWith({ hskLevel: 1 });
    expect(result.current.patterns).toEqual([PATTERN]);
  });

  it("loads again for a new level", async () => {
    const { result, rerender } = renderHook(
      ({ level }: { level: HskGoalLevel }) => useGrammarByLevel(level),
      { initialProps: { level: 1 as HskGoalLevel } },
    );
    await waitFor(() => expect(result.current.status).toBe("ready"));

    rerender({ level: 2 as HskGoalLevel });

    await waitFor(() =>
      expect(grammarService.loadPatterns).toHaveBeenLastCalledWith({ hskLevel: 2 }),
    );
  });

  it("reports failed when the load is refused, and retry loads the level again", async () => {
    vi.mocked(grammarService.loadPatterns).mockRejectedValueOnce(new Error("server error"));
    const { result } = renderHook(() => useGrammarByLevel(1));

    await waitFor(() => expect(result.current.status).toBe("failed"));
    expect(result.current.patterns).toEqual([]);

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.patterns).toEqual([PATTERN]);
    expect(grammarService.loadPatterns).toHaveBeenCalledTimes(2);
  });

  it("reports offline without a request while the browser has no connection", () => {
    const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);

    const { result } = renderHook(() => useGrammarByLevel(1));

    expect(result.current.status).toBe("offline");
    expect(grammarService.loadPatterns).not.toHaveBeenCalled();
    online.mockRestore();
  });
});
