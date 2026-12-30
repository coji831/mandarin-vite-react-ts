/**
 * @file components/__tests__/ReadList.test.tsx
 * @description ReadList (Epic 54 / Story 54-2): the loading, error (with the offline copy), empty
 * and populated states, the level chips, the "Show an easier level" fallback (not offered at
 * HSK 1), and Open and Practise typing. Props only; the page wires the data.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReadList, type ReadListProps } from "../ReadList";
import type { PassageSummary } from "../../types/api";

const TEA: PassageSummary = {
  id: "p_tea",
  title: "At the tea shop",
  hskLevel: 1,
  knownShare: 0.96,
  completed: false,
};

function props(overrides: Partial<ReadListProps> = {}): ReadListProps {
  return {
    level: 1,
    onLevelChange: vi.fn(),
    passages: [TEA],
    isGuest: false,
    isLoading: false,
    hasError: false,
    isEmpty: false,
    isOffline: false,
    onRetry: vi.fn(),
    onOpen: vi.fn(),
    onOpenTyping: vi.fn(),
    onShowEasierLevel: vi.fn(),
    ...overrides,
  };
}

describe("ReadList", () => {
  it("shows the level chips with the chosen level pressed", () => {
    render(<ReadList {...props({ level: 2 })} />);

    expect(screen.getByRole("button", { name: "HSK 2" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "HSK 1" })).toHaveAttribute("aria-pressed", "false");
  });

  it("reports a chosen level", async () => {
    const onLevelChange = vi.fn();
    render(<ReadList {...props({ onLevelChange })} />);

    await userEvent.click(screen.getByRole("button", { name: "HSK 3" }));

    expect(onLevelChange).toHaveBeenCalledWith(3);
  });

  it("shows the texts as cards with the known share and an Open button", async () => {
    const onOpen = vi.fn();
    render(<ReadList {...props({ onOpen })} />);

    expect(screen.getByText(/At the tea shop/)).toBeInTheDocument();
    expect(screen.getByText(/96% known/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Open At the tea shop" }));
    expect(onOpen).toHaveBeenCalledWith("p_tea");
  });

  it("shows the title alone for a guest", () => {
    render(<ReadList {...props({ isGuest: true })} />);

    expect(screen.getByText("At the tea shop")).toBeInTheDocument();
    expect(screen.queryByText(/known/)).not.toBeInTheDocument();
  });

  it("shows a loading status and no texts while loading", () => {
    render(<ReadList {...props({ isLoading: true, passages: [] })} />);

    expect(screen.getByRole("status", { name: "Loading texts" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Open / })).not.toBeInTheDocument();
  });

  it("shows the error with a retry, and the offline copy when the browser is offline", async () => {
    const onRetry = vi.fn();
    const { rerender } = render(<ReadList {...props({ hasError: true, passages: [], onRetry })} />);

    expect(screen.getByText("Texts could not be loaded.")).toBeInTheDocument();
    expect(screen.queryByText(/You are offline/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(<ReadList {...props({ hasError: true, isOffline: true, passages: [] })} />);
    expect(screen.getByText(/You are offline/)).toBeInTheDocument();
  });

  it("offers an easier level on an empty level above HSK 1", async () => {
    const onShowEasierLevel = vi.fn();
    render(<ReadList {...props({ level: 3, isEmpty: true, passages: [], onShowEasierLevel })} />);

    expect(screen.getByText("No passage at your level yet.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show an easier level" }));
    expect(onShowEasierLevel).toHaveBeenCalledTimes(1);
  });

  it("does not offer an easier level on an empty HSK 1", () => {
    render(<ReadList {...props({ level: 1, isEmpty: true, passages: [] })} />);

    expect(screen.getByText("No passage at your level yet.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show an easier level" })).not.toBeInTheDocument();
  });

  it("opens the typing drill from its control", async () => {
    const onOpenTyping = vi.fn();
    render(<ReadList {...props({ onOpenTyping })} />);

    await userEvent.click(screen.getByRole("button", { name: "Practise typing Pinyin" }));
    expect(onOpenTyping).toHaveBeenCalledTimes(1);
  });
});
