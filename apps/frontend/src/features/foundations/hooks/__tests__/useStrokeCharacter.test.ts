/**
 * @file features/foundations/hooks/__tests__/useStrokeCharacter.test.ts
 * @description The stroke animation page's character: it starts at 水 and a character set from the search bar or the
 * suggestion panel replaces it.
 */
import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useStrokeCharacter, DEFAULT_STROKE_CHARACTER } from "../useStrokeCharacter";

describe("useStrokeCharacter", () => {
  it("starts at the default character", () => {
    const { result } = renderHook(() => useStrokeCharacter());
    expect(result.current.character).toBe(DEFAULT_STROKE_CHARACTER);
    expect(DEFAULT_STROKE_CHARACTER).toBe("水");
  });

  it("replaces the character when one is set", () => {
    const { result } = renderHook(() => useStrokeCharacter());
    act(() => result.current.setCharacter("茶"));
    expect(result.current.character).toBe("茶");
  });
});
