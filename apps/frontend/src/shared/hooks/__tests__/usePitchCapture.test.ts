/**
 * @file usePitchCapture.test.ts
 * @description Unit/RTL tests for the capture hook (Story 31-6) with mocked
 * `navigator.mediaDevices.getUserMedia`, `AudioContext` and `MediaRecorder`.
 *
 * Verifies: the mocked mic path emits a `PitchTake` (`takeId`, ephemeral
 * `audio` Blob, `f0` samples, `durationMs`), stopping/discard/unmount stop
 * tracks and close the context (F-02 — no audio retained anywhere), permission
 * denied maps to `MIC_PERMISSION_DENIED`, unavailable maps to
 * `MIC_UNAVAILABLE`, and explicit playback uses and revokes an object URL.
 */
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PitchTake } from "../../components/PitchRecorder/PitchRecorder";
import { estimatePitchYin, usePitchCapture } from "../usePitchCapture";

const SAMPLE_RATE = 44100;
const TONE_HZ = 220;

type TrackMock = { stop: ReturnType<typeof vi.fn> };

let tracks: TrackMock[] = [];
let contexts: MockAudioContext[] = [];
let recorders: MockMediaRecorder[] = [];
let getUserMedia: ReturnType<typeof vi.fn>;
/** When true, `MediaRecorder.stop()` queues `onstop` instead of firing it sync. */
let deferStopEvent = false;
let pendingStopEvents: Array<() => void> = [];

class MockAnalyserNode {
  fftSize = 2048;
  connect = vi.fn();
  disconnect = vi.fn();
  getFloatTimeDomainData = vi.fn((buffer: Float32Array) => {
    for (let i = 0; i < buffer.length; i += 1) {
      buffer[i] = Math.sin((2 * Math.PI * TONE_HZ * i) / SAMPLE_RATE);
    }
  });
}

class MockMediaStreamSource {
  connect = vi.fn();
  disconnect = vi.fn();
}

class MockAudioContext {
  sampleRate = SAMPLE_RATE;
  createMediaStreamSource = vi.fn(() => new MockMediaStreamSource());
  createAnalyser = vi.fn(() => new MockAnalyserNode());
  close = vi.fn(() => Promise.resolve());

  constructor() {
    contexts.push(this);
  }
}

class MockMediaRecorder {
  state = "inactive";
  mimeType = "audio/webm";
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;

  constructor(public stream: MediaStream) {
    recorders.push(this);
  }

  start() {
    this.state = "recording";
  }

  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["chunk"], { type: "audio/webm" }) });
    if (deferStopEvent) {
      const handler = this.onstop;
      pendingStopEvents.push(() => handler?.());
      return;
    }
    this.onstop?.();
  }
}

function resolveStream(): MediaStream {
  const track: TrackMock = { stop: vi.fn() };
  tracks.push(track);
  return {
    getTracks: () => [track],
  } as unknown as MediaStream;
}

describe("usePitchCapture", () => {
  beforeEach(() => {
    tracks = [];
    contexts = [];
    recorders = [];
    deferStopEvent = false;
    pendingStopEvents = [];
    getUserMedia = vi.fn(async () => resolveStream());
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });
    vi.stubGlobal("AudioContext", MockAudioContext);
    vi.stubGlobal("MediaRecorder", MockMediaRecorder);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    delete (navigator as unknown as { mediaDevices?: unknown }).mediaDevices;
    recorders = [];
    deferStopEvent = false;
    pendingStopEvents = [];
  });

  it("estimates F0 with YIN from a 220 Hz frame and returns null for silence", () => {
    const frame = new Float32Array(2048);
    for (let i = 0; i < frame.length; i += 1) {
      frame[i] = Math.sin((2 * Math.PI * TONE_HZ * i) / SAMPLE_RATE);
    }
    const hz = estimatePitchYin(frame, SAMPLE_RATE);
    expect(hz).not.toBeNull();
    expect(Math.abs((hz as number) - TONE_HZ)).toBeLessThan(5);

    expect(estimatePitchYin(new Float32Array(2048), SAMPLE_RATE)).toBeNull();
  });

  it("emits a PitchTake with takeId, ephemeral audio, f0 samples and durationMs on stop", async () => {
    vi.useFakeTimers();
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const onTake = vi.fn();
    const { result } = renderHook(() => usePitchCapture({ onTake }));

    await act(async () => {
      await result.current.start();
    });
    expect(result.current.isRecording).toBe(true);
    expect(result.current.status).toBe("recording");

    await act(async () => {
      vi.advanceTimersByTime(250);
    });

    await act(async () => {
      result.current.stop();
    });

    expect(onTake).toHaveBeenCalledTimes(1);
    const take = onTake.mock.calls[0][0] as PitchTake;
    expect(take.takeId).toBeTruthy();
    expect(take.audio).toBeInstanceOf(Blob);
    expect(take.audio.size).toBeGreaterThan(0);
    expect(take.durationMs).toBeGreaterThanOrEqual(0);
    expect(take.f0.length).toBeGreaterThanOrEqual(1);
    const pitched = take.f0.filter((sample) => sample.hz !== null);
    expect(pitched.length).toBeGreaterThanOrEqual(1);
    expect(Math.abs((pitched[0].hz as number) - TONE_HZ)).toBeLessThan(5);

    expect(result.current.isRecording).toBe(false);
    expect(result.current.liveF0).toHaveLength(0);
    expect(tracks[0].stop).toHaveBeenCalledTimes(1);
    expect(contexts[0].close).toHaveBeenCalledTimes(1);
    expect(setItem).not.toHaveBeenCalled();
  });

  it("emits one take when stop is called twice before the async MediaRecorder stop event", async () => {
    // Reproduce the async gap: `recorder.state` flips to inactive synchronously
    // inside `stop()`, but the `stop` event (and `onstop`) fires later.
    deferStopEvent = true;
    const onTake = vi.fn();
    const { result } = renderHook(() => usePitchCapture({ onTake }));

    await act(async () => {
      await result.current.start();
    });
    expect(result.current.isRecording).toBe(true);

    act(() => {
      result.current.stop();
      result.current.stop();
    });
    // The queued stop event has not fired yet: no take emitted yet.
    expect(onTake).not.toHaveBeenCalled();

    act(() => {
      for (const flush of pendingStopEvents.splice(0)) flush();
    });

    expect(onTake).toHaveBeenCalledTimes(1);
    const take = onTake.mock.calls[0][0] as PitchTake;
    expect(take.takeId).toBeTruthy();
    expect(result.current.isRecording).toBe(false);
    expect(tracks[0].stop).toHaveBeenCalledTimes(1);
    expect(contexts[0].close).toHaveBeenCalledTimes(1);
  });

  it("stops take playback when a new recording starts", async () => {
    const play = vi.fn(() => Promise.resolve());
    const pause = vi.fn();
    class MockAudio {
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      play = play;
      pause = pause;
      constructor(public src: string) {}
    }
    const createObjectURL = vi.fn(() => "blob:take-start");
    const revokeObjectURL = vi.fn();
    const createDescriptor = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
    const revokeDescriptor = Object.getOwnPropertyDescriptor(URL, "revokeObjectURL");
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectURL });
    vi.stubGlobal("Audio", MockAudio);
    try {
      const { result } = renderHook(() => usePitchCapture({ onTake: vi.fn() }));
      act(() => {
        result.current.play(new Blob(["audio"], { type: "audio/webm" }));
      });
      expect(result.current.isPlaying).toBe(true);

      await act(async () => {
        await result.current.start();
      });

      expect(pause).toHaveBeenCalledTimes(1);
      expect(revokeObjectURL).toHaveBeenCalledWith("blob:take-start");
      expect(result.current.isPlaying).toBe(false);
      expect(result.current.isRecording).toBe(true);
    } finally {
      if (createDescriptor) {
        Object.defineProperty(URL, "createObjectURL", createDescriptor);
      } else {
        delete (URL as unknown as { createObjectURL?: unknown }).createObjectURL;
      }
      if (revokeDescriptor) {
        Object.defineProperty(URL, "revokeObjectURL", revokeDescriptor);
      } else {
        delete (URL as unknown as { revokeObjectURL?: unknown }).revokeObjectURL;
      }
    }
  });

  it("discards the take on discard: no onTake, tracks stopped, context closed", async () => {
    const onTake = vi.fn();
    const { result } = renderHook(() => usePitchCapture({ onTake }));

    await act(async () => {
      await result.current.start();
    });
    act(() => {
      result.current.discard();
    });

    expect(onTake).not.toHaveBeenCalled();
    expect(result.current.isRecording).toBe(false);
    expect(result.current.liveF0).toHaveLength(0);
    expect(tracks[0].stop).toHaveBeenCalled();
    expect(contexts[0].close).toHaveBeenCalled();
  });

  it("releases the stream and context on unmount without emitting a take", async () => {
    const onTake = vi.fn();
    const { result, unmount } = renderHook(() => usePitchCapture({ onTake }));

    await act(async () => {
      await result.current.start();
    });
    unmount();

    expect(onTake).not.toHaveBeenCalled();
    expect(tracks[0].stop).toHaveBeenCalled();
    expect(contexts[0].close).toHaveBeenCalled();
  });

  it("maps a denied microphone to MIC_PERMISSION_DENIED", async () => {
    getUserMedia.mockRejectedValueOnce(
      Object.assign(new Error("Permission denied"), { name: "NotAllowedError" }),
    );
    const { result } = renderHook(() => usePitchCapture({ onTake: vi.fn() }));
    await act(async () => {
      await result.current.start();
    });
    expect(result.current.error?.code).toBe("MIC_PERMISSION_DENIED");
    expect(contexts).toHaveLength(0);
    expect(result.current.isRecording).toBe(false);
  });

  it("maps a missing device to MIC_UNAVAILABLE", async () => {
    getUserMedia.mockRejectedValueOnce(
      Object.assign(new Error("No device"), { name: "NotFoundError" }),
    );
    const { result } = renderHook(() => usePitchCapture({ onTake: vi.fn() }));
    await act(async () => {
      await result.current.start();
    });
    expect(result.current.error?.code).toBe("MIC_UNAVAILABLE");
    expect(contexts).toHaveLength(0);
  });

  it("maps absent mediaDevices support to MIC_UNAVAILABLE", async () => {
    delete (navigator as unknown as { mediaDevices?: unknown }).mediaDevices;
    const { result } = renderHook(() => usePitchCapture({ onTake: vi.fn() }));
    await act(async () => {
      await result.current.start();
    });
    expect(result.current.error?.code).toBe("MIC_UNAVAILABLE");
  });

  it("plays a take explicitly through an object URL and revokes it on stop", () => {
    const play = vi.fn(() => Promise.resolve());
    const pause = vi.fn();
    class MockAudio {
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      play = play;
      pause = pause;
      constructor(public src: string) {}
    }
    const createObjectURL = vi.fn(() => "blob:take-1");
    const revokeObjectURL = vi.fn();
    const createDescriptor = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
    const revokeDescriptor = Object.getOwnPropertyDescriptor(URL, "revokeObjectURL");
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectURL });
    vi.stubGlobal("Audio", MockAudio);
    try {
      const { result } = renderHook(() => usePitchCapture({ onTake: vi.fn() }));
      const blob = new Blob(["audio"], { type: "audio/webm" });
      act(() => {
        result.current.play(blob);
      });
      expect(createObjectURL).toHaveBeenCalledWith(blob);
      expect(play).toHaveBeenCalledTimes(1);
      expect(result.current.isPlaying).toBe(true);

      act(() => {
        result.current.stopPlayback();
      });
      expect(revokeObjectURL).toHaveBeenCalledWith("blob:take-1");
      expect(pause).toHaveBeenCalled();
      expect(result.current.isPlaying).toBe(false);
    } finally {
      if (createDescriptor) {
        Object.defineProperty(URL, "createObjectURL", createDescriptor);
      } else {
        delete (URL as unknown as { createObjectURL?: unknown }).createObjectURL;
      }
      if (revokeDescriptor) {
        Object.defineProperty(URL, "revokeObjectURL", revokeDescriptor);
      } else {
        delete (URL as unknown as { revokeObjectURL?: unknown }).revokeObjectURL;
      }
    }
  });
});
