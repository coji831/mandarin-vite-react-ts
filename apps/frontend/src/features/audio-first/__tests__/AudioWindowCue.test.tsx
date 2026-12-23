/**
 * @file AudioWindowCue.test.tsx
 * @description Container wiring: prompt play, replay, expiry reveal, audio failure (Epic 38 / Story 38-7).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { AudioWindowCue } from "../components";

const audio = vi.hoisted(() => ({
  play: vi.fn(),
  state: { isPlaying: false, isLoading: false, status: "idle", error: null as string | null },
}));

vi.mock("shared/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("shared/hooks")>()),
  useAudioItemPlayback: () => ({
    play: audio.play,
    pause: vi.fn(),
    stop: vi.fn(),
    ...audio.state,
  }),
}));

function setup(onExpire = vi.fn()) {
  render(<AudioWindowCue text="爱" windowMs={5000} replayAllowed enabled onExpire={onExpire} />);
  return onExpire;
}

beforeEach(() => {
  vi.useFakeTimers();
  audio.play.mockClear();
  audio.state = { isPlaying: false, isLoading: false, status: "idle", error: null };
});
afterEach(() => vi.useRealTimers());

describe("AudioWindowCue", () => {
  it("plays the prompt on mount and replays on demand", () => {
    setup();
    expect(audio.play).toHaveBeenCalledWith("爱");
    act(() => screen.getByRole("button", { name: "Replay audio" }).click());
    expect(audio.play).toHaveBeenCalledTimes(2);
  });

  it("expires after the window and asks the host to reveal, once", () => {
    const onExpire = setup();
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByText("Time's up")).toBeInTheDocument();
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("shows the text fallback and pauses the window when audio fails", () => {
    audio.state = { isPlaying: false, isLoading: false, status: "error", error: "tts failed" };
    const onExpire = setup();
    act(() => vi.advanceTimersByTime(30000));
    expect(screen.getByText("Paused")).toBeInTheDocument();
    expect(screen.getByText("爱")).toBeInTheDocument();
    expect(onExpire).not.toHaveBeenCalled();
  });

  it("holds the window while audio is playing", () => {
    audio.state = { isPlaying: true, isLoading: false, status: "playing", error: null };
    const onExpire = setup();
    act(() => vi.advanceTimersByTime(30000));
    expect(screen.getByText("5 s")).toBeInTheDocument();
    expect(onExpire).not.toHaveBeenCalled();
  });
});
