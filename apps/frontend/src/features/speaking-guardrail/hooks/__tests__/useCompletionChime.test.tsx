/**
 * @file hooks/__tests__/useCompletionChime.test.tsx
 * @description Epic 37 Story 37-6 audio cue: the completion chime plays exactly
 * once through the shared audio module, honours the manager's muted/autoplay
 * policy, and a rejected play never breaks the completion message.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAudioManager, type AudioEngineLike, type AudioManager } from "shared/audio";
import { MS_PER_MINUTE } from "../../utils/promptTimer";
import { CHIME_ITEM, CHIME_URL, useCompletionChime } from "../useCompletionChime";

const holder = vi.hoisted(() => ({ manager: null as AudioManager | null }));

vi.mock("shared/audio", async (importOriginal) => {
  const actual = await importOriginal<typeof import("shared/audio")>();
  return { ...actual, getAudioManager: () => holder.manager ?? actual.getAudioManager() };
});

import { SpeakingPromptSurface } from "../../components/SpeakingPromptSurface";

function fakeEngine(playUrl: AudioEngineLike["playUrl"]): AudioEngineLike {
  return {
    playUrl,
    pause: vi.fn(),
    stop: vi.fn(),
    setRate: vi.fn(),
    setMuted: vi.fn(),
    unmute: vi.fn(),
    dispose: vi.fn(),
  };
}

function Probe({ manager }: { manager: AudioManager }) {
  const playChime = useCompletionChime(manager);
  return <button onClick={playChime}>chime</button>;
}

async function flush() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

function renderSurface() {
  return render(
    <MemoryRouter>
      <SpeakingPromptSurface isGuest userId={null} />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

afterEach(() => {
  holder.manager = null;
  vi.useRealTimers();
});

describe("chime asset", () => {
  it("references the static speaking-chime asset through a url candidate", () => {
    expect(CHIME_URL).toBe("/audio/speaking-chime.wav");
    expect(CHIME_ITEM.candidates).toEqual([{ kind: "url", url: CHIME_URL }]);
  });
});

describe("useCompletionChime", () => {
  it("loads the chime item and plays it once through the manager", async () => {
    const manager = createAudioManager();
    const load = vi.spyOn(manager, "load");
    const play = vi.spyOn(manager, "play").mockImplementation(() => undefined);
    render(<Probe manager={manager} />);
    fireEvent.click(screen.getByRole("button", { name: "chime" }));
    await flush();
    expect(load).toHaveBeenCalledWith([CHIME_ITEM]);
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("does not reach the engine when the policy disallows playback (muted)", async () => {
    const playUrl = vi.fn().mockResolvedValue("ended");
    const manager = createAudioManager({
      engine: fakeEngine(playUrl),
      autoplayPolicy: () => "disallowed",
    });
    render(<Probe manager={manager} />);
    fireEvent.click(screen.getByRole("button", { name: "chime" }));
    await flush();
    expect(playUrl).not.toHaveBeenCalled();
    expect(manager.getSnapshot().status).toBe("blocked");
  });

  it("swallows a rejected play without throwing", async () => {
    const playUrl = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error("blocked"), { name: "NotAllowedError" }));
    const manager = createAudioManager({
      engine: fakeEngine(playUrl),
      autoplayPolicy: () => "allowed",
    });
    render(<Probe manager={manager} />);
    fireEvent.click(screen.getByRole("button", { name: "chime" }));
    await flush();
    expect(playUrl).toHaveBeenCalledWith(CHIME_URL, 1, expect.any(AbortSignal));
    expect(manager.getSnapshot().status).toBe("blocked");
  });
});

describe("SpeakingPromptSurface completion cue", () => {
  it("plays the chime exactly once at completion", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    vi.setSystemTime(new Date("2026-12-14T10:00:00Z"));
    const playUrl = vi.fn().mockResolvedValue("ended");
    holder.manager = createAudioManager({
      engine: fakeEngine(playUrl),
      autoplayPolicy: () => "allowed",
    });
    renderSurface();
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    await act(async () => {
      vi.advanceTimersByTime(15 * MS_PER_MINUTE + 1000);
    });
    expect(playUrl).toHaveBeenCalledTimes(1);
    expect(playUrl.mock.calls[0][0]).toBe(CHIME_URL);
  });

  it("still shows the completion status when the chime play is rejected", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    vi.setSystemTime(new Date("2026-12-14T10:00:00Z"));
    const playUrl = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error("blocked"), { name: "NotAllowedError" }));
    holder.manager = createAudioManager({
      engine: fakeEngine(playUrl),
      autoplayPolicy: () => "allowed",
    });
    renderSurface();
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    await act(async () => {
      vi.advanceTimersByTime(15 * MS_PER_MINUTE + 1000);
    });
    expect(playUrl).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent("15 minutes logged");
  });

  it("is silent when playback is disallowed but the status message still shows", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    vi.setSystemTime(new Date("2026-12-14T10:00:00Z"));
    const playUrl = vi.fn().mockResolvedValue("ended");
    holder.manager = createAudioManager({
      engine: fakeEngine(playUrl),
      autoplayPolicy: () => "disallowed",
    });
    renderSurface();
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    await act(async () => {
      vi.advanceTimersByTime(15 * MS_PER_MINUTE + 1000);
    });
    expect(playUrl).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("15 minutes logged");
  });
});
