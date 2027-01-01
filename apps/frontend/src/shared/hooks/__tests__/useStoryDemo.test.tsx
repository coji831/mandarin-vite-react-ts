/**
 * @file shared/hooks/__tests__/useStoryDemo.test.tsx
 * @description The Storybook demo-control hooks for Dropdown, Modal and Sheet: each holds its demo value and a set
 * action changes it.
 */
import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useDropdownDemo, useModalSizeDemo, useSheetDemo } from "../useStoryDemo";

describe("useStoryDemo", () => {
  it("useDropdownDemo starts at the initial value and sets a new one", () => {
    const { result } = renderHook(() => useDropdownDemo<string>(null));
    expect(result.current.value).toBeNull();
    act(() => result.current.setValue("hsk1"));
    expect(result.current.value).toBe("hsk1");
  });

  it("useModalSizeDemo starts closed and opens one size", () => {
    const { result } = renderHook(() => useModalSizeDemo());
    expect(result.current.open).toBeNull();
    act(() => result.current.setOpen("md"));
    expect(result.current.open).toBe("md");
  });

  it("useSheetDemo starts closed and toggles open", () => {
    const { result } = renderHook(() => useSheetDemo());
    expect(result.current.isOpen).toBe(false);
    act(() => result.current.setIsOpen(true));
    expect(result.current.isOpen).toBe(true);
  });
});
