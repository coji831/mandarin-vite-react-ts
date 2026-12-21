/**
 * AssistantChatView.test.tsx — Epic 43 / Story 43-08. The panel's state set (empty, loading, streaming,
 * error with retry, quota, offline), the composer's disabled rules, focus on open, and the icon-free
 * send button's accessible name. The view is presentational, so these tests pass a view model directly.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { createRef } from "react";
import { AssistantChatView, type AssistantChatViewProps } from "../AssistantChatView";

const BASE: AssistantChatViewProps = {
  turns: [],
  phase: "empty",
  pending: false,
  errorMessage: null,
  announcement: null,
  draft: "",
  onDraftChange: () => {},
  onSend: () => {},
  onRetry: () => {},
  scrollRef: createRef(),
  onScroll: () => {},
  showJumpToLatest: false,
  onJumpToLatest: () => {},
};

function renderView(overrides: Partial<AssistantChatViewProps> = {}) {
  return render(<AssistantChatView {...BASE} {...overrides} />);
}

describe("AssistantChatView states", () => {
  it("empty: shows the new-session message and a focused composer", () => {
    renderView();
    expect(screen.getByText("Ask a question to begin")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText("Message the assistant"));
  });

  it("loading: shows the spinner text and locks the composer", () => {
    renderView({ phase: "loading", pending: true, turns: [] });
    expect(screen.getByText("Thinking...")).toBeTruthy();
    const composer = screen.getByLabelText("Message the assistant") as HTMLTextAreaElement;
    expect(composer.disabled).toBe(true);
  });

  it("streaming: the transcript is busy and the send button is loading and disabled", () => {
    renderView({
      phase: "streaming",
      pending: true,
      turns: [{ id: "a1", role: "assistant", text: "Say", complete: false, failed: false }],
    });
    expect(screen.getByRole("log").getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("button", { name: "Send" }).hasAttribute("disabled")).toBe(true);
  });

  it("error: states the failure as text and retries through the action", () => {
    const onRetry = vi.fn();
    renderView({ phase: "error", errorMessage: "Model unavailable", onRetry });
    expect(screen.getByText("The reply did not finish")).toBeTruthy();
    expect(screen.getByText("Model unavailable")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("quota: shows the quota notice and disables the composer", () => {
    renderView({ phase: "quota" });
    expect(screen.getByText("Guest turn limit reached")).toBeTruthy();
    const composer = screen.getByLabelText("Message the assistant") as HTMLTextAreaElement;
    expect(composer.disabled).toBe(true);
  });

  it("offline: shows the warn banner with a reconnect action", () => {
    const onRetry = vi.fn();
    renderView({ phase: "offline", onRetry });
    expect(screen.getByText("You are offline")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reconnect" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe("AssistantChatView composer", () => {
  it("sends on submit when the draft is not blank", () => {
    const onSend = vi.fn();
    renderView({ draft: "thanks", onSend });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSend).toHaveBeenCalledTimes(1);
  });

  it("keeps send disabled for a blank draft", () => {
    renderView({ draft: "   " });
    expect(screen.getByRole("button", { name: "Send" }).hasAttribute("disabled")).toBe(true);
  });

  it("reports typing through onDraftChange", () => {
    const onDraftChange = vi.fn();
    renderView({ onDraftChange });
    fireEvent.change(screen.getByLabelText("Message the assistant"), { target: { value: "hi" } });
    expect(onDraftChange).toHaveBeenCalledWith("hi");
  });

  it("offers jump-to-latest only when the reader has scrolled up", () => {
    const onJumpToLatest = vi.fn();
    renderView({ showJumpToLatest: true, onJumpToLatest });
    fireEvent.click(screen.getByRole("button", { name: "Jump to latest" }));
    expect(onJumpToLatest).toHaveBeenCalledTimes(1);
  });

  it("announces the completed reply once through the live region", () => {
    renderView({ announcement: "Say 谢谢." });
    expect(screen.getByRole("status").textContent).toBe("Assistant replied: Say 谢谢.");
  });
});
