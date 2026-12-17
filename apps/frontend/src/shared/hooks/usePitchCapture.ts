/**
 * @file usePitchCapture.ts
 * @description Stateful capture behaviour for `PitchRecorder` (Story 31-6).
 *
 * `getUserMedia` → `AudioContext` → `MediaRecorder` take + client YIN F0
 * extraction → `PitchTake` (`takeId`, ephemeral `audio`, `f0`, `durationMs`).
 * Also owns explicit take playback (never autoplay).
 *
 * F-02: raw audio is ephemeral. The hook never persists, caches or stores
 * audio; the stream is released (tracks stopped), the AudioContext is closed
 * and all chunk/sample references are cleared on stop, discard and unmount.
 * The take blob is handed to the caller once via `onTake` and not retained.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  PitchRecorderError,
  PitchSample,
  PitchTake,
} from "../components/PitchRecorder/PitchRecorder";

export type PitchCaptureStatus = "idle" | "recording";

export type UsePitchCaptureOptions = {
  /** Emits the finished take once on stop. The parent owns submit + idempotency. */
  onTake: (take: PitchTake) => void;
};

export type UsePitchCaptureReturn = {
  status: PitchCaptureStatus;
  isRecording: boolean;
  /** Capture-side error (mic permission / device). Parent errors take precedence in the component. */
  error: PitchRecorderError | null;
  liveF0: PitchSample[];
  isPlaying: boolean;
  start: () => Promise<void>;
  stop: () => void;
  discard: () => void;
  play: (audio: Blob) => void;
  stopPlayback: () => void;
};

const F0_SAMPLE_INTERVAL_MS = 100;
const F0_FFT_SIZE = 2048;
const YIN_THRESHOLD = 0.15;
const YIN_FALLBACK_THRESHOLD = 0.3;
const MIN_F0_HZ = 60;
const MAX_F0_HZ = 1000;

type AudioContextCtor = new () => AudioContext;

type PlaybackHandle = {
  element: HTMLAudioElement;
  url: string;
};

type AudioWindow = {
  AudioContext?: AudioContextCtor;
  webkitAudioContext?: AudioContextCtor;
};

function now(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as AudioWindow;
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

function createTakeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `take-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function mapCaptureError(cause: unknown): PitchRecorderError {
  const name =
    typeof cause === "object" && cause !== null && "name" in cause
      ? String((cause as { name?: unknown }).name)
      : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
    return {
      code: "MIC_PERMISSION_DENIED",
      message: "Microphone permission was denied. Allow microphone access and try again.",
    };
  }
  return {
    code: "MIC_UNAVAILABLE",
    message: "No microphone is available on this device.",
  };
}

/**
 * YIN pitch estimator over one time-domain frame. Returns Hz, or null when the
 * frame has no clear periodic pitch.
 */
export function estimatePitchYin(samples: Float32Array, sampleRate: number): number | null {
  if (sampleRate <= 0) return null;
  const maxTau = Math.min(Math.floor(sampleRate / MIN_F0_HZ), Math.floor(samples.length / 2));
  const minTau = Math.max(2, Math.floor(sampleRate / MAX_F0_HZ));
  if (maxTau <= minTau) return null;
  const windowSize = samples.length - maxTau;
  if (windowSize <= 0) return null;

  const diff = new Float32Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau += 1) {
    let sum = 0;
    for (let i = 0; i < windowSize; i += 1) {
      const delta = samples[i] - samples[i + tau];
      sum += delta * delta;
    }
    diff[tau] = sum;
  }

  const cmnd = new Float32Array(maxTau + 1);
  cmnd[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= maxTau; tau += 1) {
    running += diff[tau];
    cmnd[tau] = running === 0 ? 1 : (diff[tau] * tau) / running;
  }

  let tau = minTau;
  while (tau <= maxTau) {
    if (cmnd[tau] < YIN_THRESHOLD) {
      while (tau + 1 <= maxTau && cmnd[tau + 1] < cmnd[tau]) tau += 1;
      return sampleRate / tau;
    }
    tau += 1;
  }

  let bestTau = -1;
  let bestValue = Infinity;
  for (let candidate = minTau; candidate <= maxTau; candidate += 1) {
    if (cmnd[candidate] < bestValue) {
      bestValue = cmnd[candidate];
      bestTau = candidate;
    }
  }
  if (bestTau > 0 && bestValue < YIN_FALLBACK_THRESHOLD) return sampleRate / bestTau;
  return null;
}

export function usePitchCapture(options: UsePitchCaptureOptions): UsePitchCaptureReturn {
  const onTakeRef = useRef(options.onTake);
  onTakeRef.current = options.onTake;

  const [status, setStatusState] = useState<PitchCaptureStatus>("idle");
  const [error, setError] = useState<PitchRecorderError | null>(null);
  const [liveF0, setLiveF0] = useState<PitchSample[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);

  const statusRef = useRef<PitchCaptureStatus>("idle");
  const mountedRef = useRef(true);
  const generationRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const stoppingRef = useRef(false);
  const chunksRef = useRef<Blob[]>([]);
  const samplesRef = useRef<PitchSample[]>([]);
  const startedAtRef = useRef(0);
  const sampleTimerRef = useRef<number | null>(null);
  const playbackRef = useRef<PlaybackHandle | null>(null);

  const setStatus = useCallback((next: PitchCaptureStatus) => {
    statusRef.current = next;
    setStatusState(next);
  }, []);

  const clearSampling = useCallback(() => {
    if (sampleTimerRef.current !== null) {
      window.clearInterval(sampleTimerRef.current);
      sampleTimerRef.current = null;
    }
  }, []);

  const releaseMedia = useCallback(() => {
    clearSampling();
    const stream = streamRef.current;
    streamRef.current = null;
    if (stream) {
      for (const track of stream.getTracks()) {
        try {
          track.stop();
        } catch {
          /* already released */
        }
      }
    }
    const source = sourceRef.current;
    sourceRef.current = null;
    if (source) {
      try {
        source.disconnect();
      } catch {
        /* not connected */
      }
    }
    const analyser = analyserRef.current;
    analyserRef.current = null;
    if (analyser) {
      try {
        analyser.disconnect();
      } catch {
        /* not connected */
      }
    }
    const context = contextRef.current;
    contextRef.current = null;
    if (context) {
      try {
        const closing = context.close();
        if (closing && typeof closing.catch === "function") {
          void closing.catch(() => undefined);
        }
      } catch {
        /* already closed */
      }
    }
  }, [clearSampling]);

  const clearPlayback = useCallback(() => {
    const current = playbackRef.current;
    playbackRef.current = null;
    if (!current) return;
    current.element.onended = null;
    current.element.onerror = null;
    try {
      current.element.pause();
    } catch {
      /* already stopped */
    }
    try {
      URL.revokeObjectURL(current.url);
    } catch {
      /* object URL already revoked */
    }
  }, []);

  const stopPlayback = useCallback(() => {
    clearPlayback();
    setIsPlaying(false);
  }, [clearPlayback]);

  const sampleFrame = useCallback(() => {
    const analyser = analyserRef.current;
    const context = contextRef.current;
    if (!analyser || !context) return;
    const frame = new Float32Array(analyser.fftSize || F0_FFT_SIZE);
    analyser.getFloatTimeDomainData(frame);
    const hz = estimatePitchYin(frame, context.sampleRate);
    const sample: PitchSample = {
      tMs: Math.max(0, Math.round(now() - startedAtRef.current)),
      hz,
    };
    samplesRef.current = [...samplesRef.current, sample];
    setLiveF0(samplesRef.current);
  }, []);

  const start = useCallback(async () => {
    // Starting a new capture always silences any take playback first (the
    // Play/Stop control may be about to unmount or be replaced).
    stopPlayback();
    if (statusRef.current === "recording") return;
    stoppingRef.current = false;
    const generation = generationRef.current + 1;
    generationRef.current = generation;
    setError(null);
    releaseMedia();
    setLiveF0([]);
    chunksRef.current = [];
    samplesRef.current = [];

    const mediaDevices = typeof navigator !== "undefined" ? navigator.mediaDevices : undefined;
    if (!mediaDevices || typeof mediaDevices.getUserMedia !== "function") {
      setError({
        code: "MIC_UNAVAILABLE",
        message: "No microphone is available on this device.",
      });
      return;
    }

    let stream: MediaStream;
    try {
      stream = await mediaDevices.getUserMedia({ audio: true });
    } catch (cause) {
      if (generation === generationRef.current) setError(mapCaptureError(cause));
      return;
    }

    if (generation !== generationRef.current || !mountedRef.current) {
      for (const track of stream.getTracks()) {
        try {
          track.stop();
        } catch {
          /* already released */
        }
      }
      return;
    }
    streamRef.current = stream;

    const AudioCtor = getAudioContextCtor();
    if (!AudioCtor || typeof MediaRecorder === "undefined") {
      releaseMedia();
      setError({
        code: "MIC_UNAVAILABLE",
        message: "Audio capture is not supported in this browser.",
      });
      return;
    }

    let context: AudioContext;
    try {
      context = new AudioCtor();
    } catch {
      releaseMedia();
      setError({
        code: "MIC_UNAVAILABLE",
        message: "Audio capture is not supported in this browser.",
      });
      return;
    }
    contextRef.current = context;

    try {
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = F0_FFT_SIZE;
      source.connect(analyser);
      sourceRef.current = source;
      analyserRef.current = analyser;

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      const chunks: Blob[] = [];
      chunksRef.current = chunks;
      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = null;
      recorder.start();
    } catch {
      releaseMedia();
      setError({
        code: "MIC_UNAVAILABLE",
        message: "No microphone is available on this device.",
      });
      return;
    }

    startedAtRef.current = now();
    samplesRef.current = [];
    setLiveF0([]);
    setStatus("recording");
    sampleTimerRef.current = window.setInterval(sampleFrame, F0_SAMPLE_INTERVAL_MS);
  }, [releaseMedia, sampleFrame, setStatus, stopPlayback]);

  const stop = useCallback(() => {
    // `MediaRecorder.stop()` flips `state` synchronously but the `stop` event
    // (and therefore `finish()`) is asynchronous. Guard the gap synchronously:
    // a second rapid Stop click is a no-op and `finish()` can only emit once.
    if (statusRef.current !== "recording" || stoppingRef.current) return;
    stoppingRef.current = true;
    clearSampling();
    const generation = generationRef.current;
    const recorder = recorderRef.current;
    const chunks = chunksRef.current;
    const samples = samplesRef.current;
    const durationMs = Math.max(0, Math.round(now() - startedAtRef.current));
    const mimeType = recorder?.mimeType || "audio/webm";
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      stoppingRef.current = false;
      if (recorder) {
        recorder.onstop = null;
        recorder.ondataavailable = null;
      }
      chunksRef.current = [];
      samplesRef.current = [];
      recorderRef.current = null;
      releaseMedia();
      setStatus("idle");
      setLiveF0([]);
      if (generation !== generationRef.current || !mountedRef.current) return;
      const audio = new Blob(chunks, { type: mimeType });
      const take: PitchTake = {
        takeId: createTakeId(),
        audio,
        f0: samples,
        durationMs,
      };
      onTakeRef.current(take);
    };

    if (!recorder) {
      finish();
      return;
    }
    recorder.onstop = () => {
      recorder.onstop = null;
      finish();
    };
    try {
      if (recorder.state !== "inactive") {
        recorder.stop();
      } else {
        finish();
      }
    } catch {
      recorder.onstop = null;
      finish();
    }
  }, [clearSampling, releaseMedia, setStatus]);

  const discard = useCallback(() => {
    generationRef.current += 1;
    stoppingRef.current = false;
    clearSampling();
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      try {
        if (recorder.state !== "inactive") recorder.stop();
      } catch {
        /* already stopped */
      }
    }
    chunksRef.current = [];
    samplesRef.current = [];
    releaseMedia();
    setLiveF0([]);
    setStatus("idle");
    setError(null);
    stopPlayback();
  }, [clearSampling, releaseMedia, setStatus, stopPlayback]);

  const play = useCallback(
    (audio: Blob) => {
      stopPlayback();
      if (
        typeof URL === "undefined" ||
        typeof URL.createObjectURL !== "function" ||
        typeof Audio === "undefined"
      ) {
        return;
      }
      let url: string;
      try {
        url = URL.createObjectURL(audio);
      } catch {
        return;
      }
      const element = new Audio(url);
      playbackRef.current = { element, url };
      element.onended = () => stopPlayback();
      element.onerror = () => stopPlayback();
      setIsPlaying(true);
      try {
        const result = element.play();
        if (result && typeof result.catch === "function") {
          void result.catch(() => stopPlayback());
        }
      } catch {
        stopPlayback();
      }
    },
    [stopPlayback],
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      generationRef.current += 1;
      stoppingRef.current = false;
      clearSampling();
      const recorder = recorderRef.current;
      recorderRef.current = null;
      if (recorder) {
        recorder.ondataavailable = null;
        recorder.onstop = null;
        try {
          if (recorder.state !== "inactive") recorder.stop();
        } catch {
          /* already stopped */
        }
      }
      chunksRef.current = [];
      samplesRef.current = [];
      releaseMedia();
      clearPlayback();
    };
  }, [clearPlayback, clearSampling, releaseMedia]);

  return {
    status,
    isRecording: status === "recording",
    error,
    liveF0,
    isPlaying,
    start,
    stop,
    discard,
    play,
    stopPlayback,
  };
}
