/**
 * @file ResponseWindowCueView.test.tsx
 * @description Cue states, replay, text fallback, a11y floor (Epic 38 / Story 38-7).
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ResponseWindowCueView, type ResponseWindowCueViewProps } from "../components";

const BASE: ResponseWindowCueViewProps = {
  state: "counting",
  remainingSeconds: 5,
  replayAllowed: true,
  replayDisabled: false,
  onReplay: () => {},
  audioFailed: false,
  offline: false,
};

describe("ResponseWindowCueView", () => {
  it("shows the counting chip as text", () => {
    render(<ResponseWindowCueView {...BASE} />);
    expect(screen.getByText("5 s")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("keeps the seconds text while replaying", () => {
    render(<ResponseWindowCueView {...BASE} state="replaying" remainingSeconds={5} />);
    expect(screen.getByText("5 s")).toBeInTheDocument();
  });

  it("shows Time's up and announces it through role=status without moving focus", () => {
    render(<ResponseWindowCueView {...BASE} state="expired" remainingSeconds={0} />);
    expect(screen.getByText("Time's up")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/time's up/i);
    expect(document.body).toHaveFocus();
  });

  it("shows Paused and announces unavailable audio", () => {
    render(<ResponseWindowCueView {...BASE} state="paused" audioFailed fallbackText="爱" />);
    expect(screen.getByText("Paused")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/audio unavailable/i);
  });

  it("renders the text fallback when audio failed", () => {
    render(<ResponseWindowCueView {...BASE} state="paused" audioFailed fallbackText="爱" />);
    expect(screen.getByText("爱")).toBeInTheDocument();
  });

  it("replays through a native, keyboard-operable button", async () => {
    const user = userEvent.setup();
    const onReplay = vi.fn();
    render(<ResponseWindowCueView {...BASE} onReplay={onReplay} />);
    const button = screen.getByRole("button", { name: "Replay audio" });
    expect(button.tagName).toBe("BUTTON");
    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onReplay).toHaveBeenCalledTimes(2);
  });

  it("disables replay while synthesising and hides it when not allowed", () => {
    const { rerender } = render(<ResponseWindowCueView {...BASE} replayDisabled />);
    expect(screen.getByRole("button", { name: "Replay audio" })).toBeDisabled();
    rerender(<ResponseWindowCueView {...BASE} replayAllowed={false} />);
    expect(screen.queryByRole("button", { name: "Replay audio" })).not.toBeInTheDocument();
  });

  it("explains cached-only replay when offline", () => {
    render(<ResponseWindowCueView {...BASE} offline />);
    expect(screen.getByText(/cached audio only/i)).toBeInTheDocument();
  });
});
