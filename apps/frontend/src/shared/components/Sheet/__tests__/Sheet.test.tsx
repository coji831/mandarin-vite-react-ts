/**
 * @file shared/components/Sheet/__tests__/Sheet.test.tsx
 * @description The shared sheet (Epic 50 Story 50-3) on spine's Modal.
 */
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Sheet } from "../Sheet";

function sheet(onClose: () => void, isOpen = true) {
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Menu">
      <button type="button">Inside</button>
    </Sheet>
  );
}

describe("Sheet", () => {
  it("renders nothing while closed", () => {
    render(sheet(vi.fn(), false));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("is a named modal dialog with a Close control", () => {
    const onClose = vi.fn();
    render(sheet(onClose));
    expect(screen.getByRole("dialog", { name: "Menu" })).toHaveAttribute("aria-modal", "true");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("keeps focus inside when the parent rerenders with a new onClose", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(sheet(first));
    screen.getByRole("button", { name: "Inside" }).focus();

    rerender(sheet(second));

    expect(screen.getByRole("button", { name: "Inside" })).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(second).toHaveBeenCalledOnce();
    expect(first).not.toHaveBeenCalled();
  });
});
