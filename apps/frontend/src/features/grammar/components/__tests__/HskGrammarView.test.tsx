/**
 * HskGrammarView.test.tsx — Epic 55 / Story 55-10. The HSK grammar body shows the level chips and one state per status:
 * loading, failed (retry), offline (retry), empty (spine Empty) and populated rows that open the hub.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { HskGrammarView } from "../HskGrammarView";
import type { GrammarPatternData } from "../../types";

const PATTERN: GrammarPatternData = {
  id: "gr_0005",
  name: "吗",
  structure: "S + 吗?",
  phase: 2,
  hskLevel: 1,
  exampleCount: 1,
};

function renderView(overrides: Partial<Parameters<typeof HskGrammarView>[0]> = {}) {
  const props = {
    level: 1 as const,
    status: "ready" as const,
    patterns: [PATTERN],
    onLevelChange: vi.fn(),
    onRetry: vi.fn(),
    onPatternClick: vi.fn(),
    ...overrides,
  };
  render(<HskGrammarView {...props} />);
  return props;
}

describe("HskGrammarView", () => {
  it("offers HSK 1 and HSK 2 with the chosen level pressed and reports a change", () => {
    const props = renderView({ level: 1 });

    expect(screen.getByRole("button", { name: "HSK 1" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "HSK 2" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("button", { name: "HSK 3" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "HSK 2" }));
    expect(props.onLevelChange).toHaveBeenCalledWith(2);
  });

  it("shows skeleton rows with a status while loading", () => {
    renderView({ status: "loading", patterns: [] });
    expect(screen.getByRole("status", { name: "Loading grammar patterns" })).toBeInTheDocument();
  });

  it("shows the error alert and retries on Try again", () => {
    const props = renderView({ status: "failed", patterns: [] });

    expect(screen.getByText("Grammar patterns could not load.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("shows the offline alert and retries on Try again", () => {
    const props = renderView({ status: "offline", patterns: [] });

    expect(screen.getByText("You are offline.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("shows the empty state for a level with no patterns", () => {
    renderView({ status: "ready", patterns: [], level: 2 });
    expect(screen.getByText("No grammar patterns at HSK 2")).toBeInTheDocument();
  });

  it("lists each pattern and opens it when the row is chosen", () => {
    const props = renderView();

    const list = screen.getByRole("list", { name: "Grammar patterns" });
    expect(list).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /吗/ }));
    expect(props.onPatternClick).toHaveBeenCalledWith(PATTERN);
  });
});
