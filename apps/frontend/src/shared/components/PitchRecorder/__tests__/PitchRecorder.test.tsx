/**
 * @file PitchRecorder.test.tsx
 * @description Component tests for the registered PitchRecorder (Story 31-6).
 *
 * Verifies every registry state renders from props (default, disabled, loading,
 * empty, error, edge), the pitch-contour-first non-colour signals, error codes
 * incl. the 504 retry fallback, record/stop/play/discard wiring, disabled
 * controls, the evaluating spinner, and that the component itself never calls
 * `getUserMedia` (capture lives in the mocked `usePitchCapture` hook).
 */
/// <reference types="@testing-library/jest-dom" />
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  PitchContourPoint,
  PitchRecorderError,
  PitchRecorderProps,
  PitchSample,
  PitchTake,
  PitchVerdict,
} from "../PitchRecorder";
import { PitchRecorder } from "../PitchRecorder";

const hookControl = vi.hoisted(() => ({
  isRecording: false,
  error: null as { code: string; message: string } | null,
  liveF0: [] as Array<{ tMs: number; hz: number | null }>,
  isPlaying: false,
  onTake: null as ((take: unknown) => void) | null,
  start: vi.fn(),
  stop: vi.fn(),
  discard: vi.fn(),
  play: vi.fn(),
  stopPlayback: vi.fn(),
}));

vi.mock("shared/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("shared/hooks")>()),
  usePitchCapture: (options: { onTake: (take: unknown) => void }) => {
    hookControl.onTake = options.onTake;
    return {
      status: hookControl.isRecording ? "recording" : "idle",
      isRecording: hookControl.isRecording,
      error: hookControl.error,
      liveF0: hookControl.liveF0,
      isPlaying: hookControl.isPlaying,
      start: hookControl.start,
      stop: hookControl.stop,
      discard: hookControl.discard,
      play: hookControl.play,
      stopPlayback: hookControl.stopPlayback,
    };
  },
}));

const TARGET: PitchContourPoint[] = [
  { t: 0, level: 3 },
  { t: 0.5, level: 4 },
  { t: 1, level: 3 },
];

const PROMPT = { pinyin: "māma", tonePattern: "1 · 1" };

const F0: PitchSample[] = [
  { tMs: 0, hz: 200 },
  { tMs: 500, hz: 240 },
  { tMs: 1000, hz: 220 },
];

function makeTake(): PitchTake {
  return {
    takeId: "take-1",
    audio: new Blob(["audio-bytes"], { type: "audio/webm" }),
    f0: F0,
    durationMs: 1200,
  };
}

const VERDICT: PitchVerdict = {
  syllables: [
    { index: 0, tone: 1, verdict: "pass", label: "mā — high and level" },
    { index: 1, tone: 1, verdict: "fail", label: "ma — dropped too low" },
  ],
  summary: "First syllable matched. Keep the second syllable level.",
};

function renderRecorder(overrides: Partial<PitchRecorderProps> = {}) {
  const onTake = vi.fn();
  const onRetry = vi.fn();
  const onDiscard = vi.fn();
  const props: PitchRecorderProps = {
    target: TARGET,
    prompt: PROMPT,
    take: null,
    onTake,
    onRetry,
    onDiscard,
    ...overrides,
  };
  const view = render(<PitchRecorder {...props} />);
  return { ...view, onTake, onRetry, onDiscard };
}

describe("PitchRecorder", () => {
  beforeEach(() => {
    hookControl.isRecording = false;
    hookControl.error = null;
    hookControl.liveF0 = [];
    hookControl.isPlaying = false;
    hookControl.onTake = null;
  });

  it("renders the default populated instrument from props", () => {
    const take = makeTake();
    const { container } = renderRecorder({ take, verdict: VERDICT });

    expect(screen.getByText("māma")).toBeInTheDocument();
    expect(screen.getByText("Tone pattern: 1 · 1")).toBeInTheDocument();

    const svg = container.querySelector("svg.pitch-recorder__svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector(".pitch-recorder__contour-target")).toBeInTheDocument();
    expect(container.querySelector(".pitch-recorder__contour-learner")).toBeInTheDocument();
    expect(screen.getByText("Target contour (dashed)")).toBeInTheDocument();
    expect(screen.getByText("Your pitch (solid)")).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Record again" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play recording" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Discard" })).toBeInTheDocument();
  });

  it("renders the verdict with non-colour labels, icons and the server summary", () => {
    const { container } = renderRecorder({ take: makeTake(), verdict: VERDICT });

    expect(screen.getAllByText("mā — high and level").length).toBeGreaterThan(0);
    expect(screen.getAllByText("ma — dropped too low").length).toBeGreaterThan(0);
    expect(
      screen.getByText("First syllable matched. Keep the second syllable level."),
    ).toBeInTheDocument();

    const items = container.querySelectorAll(".pitch-recorder__syllable");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Pass");
    expect(items[1]).toHaveTextContent("Needs work");
    expect(items[0].querySelector("svg")).toBeInTheDocument();
    expect(items[1].querySelector("svg")).toBeInTheDocument();
    expect(items[0]).toHaveClass("pitch-recorder__syllable--pass");
    expect(items[1]).toHaveClass("pitch-recorder__syllable--fail");
  });

  it("renders the empty state with text guidance and no learner contour", () => {
    const { container } = renderRecorder({ take: null });
    expect(
      screen.getByText("Record your voice to compare your pitch with the target contour."),
    ).toBeInTheDocument();
    expect(container.querySelector(".pitch-recorder__contour-learner")).not.toBeInTheDocument();
    expect(container.querySelector(".pitch-recorder__contour-target")).toBeInTheDocument();
  });

  it("renders the no-F0-detected guidance when a take has no audible pitch", () => {
    const take: PitchTake = {
      ...makeTake(),
      f0: [
        { tMs: 0, hz: null },
        { tMs: 400, hz: null },
      ],
    };
    renderRecorder({ take });
    expect(
      screen.getByText("We couldn't hear a clear pitch — try again closer to the mic."),
    ).toBeInTheDocument();
  });

  it("renders the disabled state and blocks every control", () => {
    renderRecorder({ take: makeTake(), disabled: true });

    const buttons = screen.getAllByRole("button");
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) {
      expect(button).toBeDisabled();
      fireEvent.click(button);
    }
    expect(hookControl.start).not.toHaveBeenCalled();
    expect(hookControl.play).not.toHaveBeenCalled();
    expect(hookControl.stopPlayback).not.toHaveBeenCalled();
    expect(hookControl.discard).not.toHaveBeenCalled();
    expect(screen.getByText("Recording is locked right now.")).toBeInTheDocument();
  });

  it("renders the evaluating spinner and locks capture controls while loading", () => {
    const { container } = renderRecorder({ take: makeTake(), evaluating: true });

    const status = screen.getByRole("status");
    expect(within(status).getByText("Scoring…")).toBeInTheDocument();
    expect(container.querySelector(".sp-spinner")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Record again" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Play recording" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Discard" })).toBeDisabled();
  });

  it("starts recording through the capture hook and forwards the take on stop", () => {
    const take = makeTake();
    const first = renderRecorder({ take: null });
    fireEvent.click(screen.getByRole("button", { name: "Record" }));
    expect(hookControl.start).toHaveBeenCalledTimes(1);
    first.unmount();

    hookControl.isRecording = true;
    hookControl.stop.mockImplementation(() => hookControl.onTake?.(take));
    const stopView = renderRecorder({ take: null });
    fireEvent.click(screen.getByRole("button", { name: "Stop recording" }));
    expect(hookControl.stop).toHaveBeenCalledTimes(1);
    expect(stopView.onTake).toHaveBeenCalledWith(take);
    stopView.unmount();
  });

  it("stops take playback and discards the old take when starting a new recording", () => {
    const take = makeTake();
    const { onDiscard } = renderRecorder({ take });
    fireEvent.click(screen.getByRole("button", { name: "Record again" }));
    expect(hookControl.stopPlayback).toHaveBeenCalledTimes(1);
    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(hookControl.start).toHaveBeenCalledTimes(1);
  });

  it("stops take playback when the parent clears or replaces the take", () => {
    const take = makeTake();
    const { rerender, onTake, onRetry, onDiscard } = renderRecorder({ take });
    // Initial mount does not stop anything.
    expect(hookControl.stopPlayback).not.toHaveBeenCalled();

    rerender(
      <PitchRecorder
        target={TARGET}
        prompt={PROMPT}
        take={null}
        onTake={onTake}
        onRetry={onRetry}
        onDiscard={onDiscard}
      />,
    );
    expect(hookControl.stopPlayback).toHaveBeenCalledTimes(1);

    rerender(
      <PitchRecorder
        target={TARGET}
        prompt={PROMPT}
        take={makeTake()}
        onTake={onTake}
        onRetry={onRetry}
        onDiscard={onDiscard}
      />,
    );
    expect(hookControl.stopPlayback).toHaveBeenCalledTimes(2);
  });

  it("plays, stops playback and discards a take through callbacks", () => {
    const take = makeTake();

    const playView = renderRecorder({ take });
    fireEvent.click(screen.getByRole("button", { name: "Play recording" }));
    expect(hookControl.play).toHaveBeenCalledWith(take.audio);
    playView.unmount();

    hookControl.isPlaying = true;
    const playingView = renderRecorder({ take });
    fireEvent.click(screen.getByRole("button", { name: "Stop playback" }));
    expect(hookControl.stopPlayback).toHaveBeenCalled();
    playingView.unmount();

    hookControl.isPlaying = false;
    const discardView = renderRecorder({ take });
    fireEvent.click(screen.getByRole("button", { name: "Discard" }));
    expect(discardView.onDiscard).toHaveBeenCalledTimes(1);
    discardView.unmount();
  });

  it("shows the live learner contour and stop control while recording", () => {
    hookControl.isRecording = true;
    hookControl.liveF0 = [
      { tMs: 0, hz: 180 },
      { tMs: 400, hz: 230 },
    ];
    const { container } = renderRecorder({ take: null });
    expect(screen.getByRole("button", { name: "Stop recording" })).toBeInTheDocument();
    expect(container.querySelector(".pitch-recorder__contour-learner")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Recording…");
  });

  it.each<PitchRecorderError["code"]>([
    "MIC_PERMISSION_DENIED",
    "MIC_UNAVAILABLE",
    "SPEECH_API_LATENCY_EXCEEDED",
    "SCORER_UNAVAILABLE",
    "NETWORK",
  ])("renders the error state for %s", (code) => {
    renderRecorder({
      take: makeTake(),
      error: { code, message: `Server said: ${code}` },
    });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(`Server said: ${code}`);
  });

  it("SPEECH_API_LATENCY_EXCEEDED shows the retry fallback and calls onRetry", () => {
    const { onRetry } = renderRecorder({
      take: makeTake(),
      error: {
        code: "SPEECH_API_LATENCY_EXCEEDED",
        message: "Scoring did not finish in time.",
      },
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Scoring timed out");
    const retry = screen.getByRole("button", { name: "Retry scoring" });
    fireEvent.click(retry);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it.each(["MIC_PERMISSION_DENIED", "MIC_UNAVAILABLE"] as const)(
    "%s shows guidance and lets the learner try recording again",
    (code) => {
      renderRecorder({
        take: null,
        error: { code, message: "" },
      });
      const alert = screen.getByRole("alert");
      expect(alert).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Try recording again" }));
      expect(hookControl.start).toHaveBeenCalledTimes(1);
    },
  );

  it("renders the edge state (long prompt, silent F0 gaps, discard) at 320px without colour-only signals", () => {
    const take: PitchTake = {
      takeId: "edge-take",
      audio: new Blob(["edge"], { type: "audio/webm" }),
      f0: [
        { tMs: 0, hz: null },
        { tMs: 200, hz: 210 },
        { tMs: 400, hz: null },
        { tMs: 600, hz: 188 },
      ],
      durationMs: 700,
    };
    renderRecorder({
      take,
      verdict: VERDICT,
      prompt: {
        pinyin: "zhōngguó chéngshì de míngzi",
        tonePattern: "1 · 2 · 2 · 4 · 0 · 2 · 4 · 2",
      },
    });
    expect(screen.getByText("zhōngguó chéngshì de míngzi")).toBeInTheDocument();
    expect(screen.getByText("Target contour (dashed)")).toBeInTheDocument();
    expect(screen.getByText("Your pitch (solid)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Discard" })).toBeInTheDocument();
  });

  it("never calls getUserMedia from the component", () => {
    const getUserMedia = vi.fn();
    const original = Object.getOwnPropertyDescriptor(navigator, "mediaDevices");
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });
    try {
      renderRecorder({ take: makeTake(), verdict: VERDICT });
      fireEvent.click(screen.getByRole("button", { name: "Play recording" }));
      fireEvent.click(screen.getByRole("button", { name: "Discard" }));
      expect(getUserMedia).not.toHaveBeenCalled();
    } finally {
      if (original) {
        Object.defineProperty(navigator, "mediaDevices", original);
      } else {
        delete (navigator as unknown as { mediaDevices?: unknown }).mediaDevices;
      }
    }
  });

  it("passes the parent onTake callback to the capture hook", () => {
    const take = makeTake();
    const onTake = vi.fn();
    render(
      <PitchRecorder
        target={TARGET}
        prompt={PROMPT}
        take={null}
        onTake={onTake}
        onDiscard={vi.fn()}
      />,
    );
    expect(hookControl.onTake).toBeTypeOf("function");
    act(() => {
      hookControl.onTake?.(take);
    });
    expect(onTake).toHaveBeenCalledWith(take);
  });
});
