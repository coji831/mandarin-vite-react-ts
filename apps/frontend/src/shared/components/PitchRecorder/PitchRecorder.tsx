/**
 * @file PitchRecorder.tsx
 * @description Registered recording + pitch-contour-first F0 overlay + playback
 * component for one spoken prompt (Epic 31, Story 31-6; README Design note §3).
 *
 * Contract:
 *   - Props/type names are the source of truth (README §3). The component renders
 *     every state from props and calls callbacks; it owns no scoring, no pass
 *     computation and no persistence (F-02).
 *   - Mic capture / WebAudio / MediaRecorder / YIN live in `usePitchCapture`; the
 *     component itself touches no microphone or audio API. A story renders props
 *     only and never calls `getUserMedia`.
 *   - Pitch-contour-first (A36): target contour dashed in `--ink-2`, learner
 *     contour solid in `--accent-ink`, grid/axis `--md-tone-contour-bg` /
 *     `--md-tone-contour-axis`; the SVG is aria-hidden and a text legend + the
 *     server `summary` carry the same information.
 *   - Per-syllable verdict = Icon check/cross + status colour + text label —
 *     never colour alone.
 *   - Native <button> through shared Button; no keydown double-fire.
 */
import { useEffect, useRef } from "react";
import { Box, Spinner } from "@coji831/spine-react";
import { useHanzi, usePitchCapture } from "shared/hooks";
import { Button } from "../Button/Button";
import { Icon } from "../Icon/Icon";
import "./PitchRecorder.css";

export type PitchContourPoint = { t: number; level: number }; // 0–5 pitch levels, normalised
export type PitchSample = { tMs: number; hz: number | null }; // client YIN/WebAudio F0 observations
export type PitchVerdict = {
  syllables: Array<{
    index: number;
    tone: 1 | 2 | 3 | 4 | 5;
    verdict: "pass" | "fail";
    label: string;
  }>;
  summary: string; // server text (never computed here)
};
export type PitchTake = {
  takeId: string; // one identity per recording; the parent sends it as the Idempotency-Key (F-08)
  audio: Blob; // ephemeral — never persisted, cached or stored (F-02)
  f0: PitchSample[]; // the client leg of the hybrid seam
  durationMs: number;
};
export type PitchRecorderError = {
  code:
    | "MIC_PERMISSION_DENIED"
    | "MIC_UNAVAILABLE"
    | "SPEECH_API_LATENCY_EXCEEDED"
    | "SCORER_UNAVAILABLE"
    | "NETWORK";
  message: string; // server error contract text when present
};

export type PitchRecorderProps = {
  /** Target contour drawn under the learner's contour (pitch-contour-first, A36). */
  target: PitchContourPoint[];
  /** Prompt metadata, rendered as text. */
  prompt: { pinyin: string; tonePattern?: string };
  /** The current take (parent-owned) or null when nothing is recorded yet. */
  take: PitchTake | null;
  /** True while the scoring POST is in flight (< 1.5 s) — UI-FIX-07 evaluating spinner. */
  evaluating?: boolean;
  /** Server verdict for the current take; null until scored. */
  verdict?: PitchVerdict | null;
  /** Mic / network / 504 error; SPEECH_API_LATENCY_EXCEEDED renders the self-check retry fallback. */
  error?: PitchRecorderError | null;
  /** Lock all capture controls (no prompt / step locked / quota exhausted / evaluating). */
  disabled?: boolean;
  /** Capture leg emits the take once on stop; the parent owns submit + idempotency. */
  onTake: (take: PitchTake) => void;
  /** UI-FIX-07 retry: re-submit the same take with the same Idempotency-Key (F-08). */
  onRetry?: () => void;
  /** Drop the take and re-record (audio discarded, F-02). */
  onDiscard: () => void;
};

const VB_W = 320;
const VB_H = 140;
const VB_PAD = 8;
const MAX_LEVEL = 5;

function svgX(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return VB_PAD + clamped * (VB_W - VB_PAD * 2);
}

function svgY(level: number): number {
  const clamped = Math.min(MAX_LEVEL, Math.max(0, level));
  return VB_H - VB_PAD - (clamped / MAX_LEVEL) * (VB_H - VB_PAD * 2);
}

/** Build an SVG polyline path from normalised contour points. */
function buildContourPath(points: PitchContourPoint[]): string {
  if (points.length === 0) return "";
  const coords = points.map((p) => `${svgX(p.t).toFixed(1)} ${svgY(p.level).toFixed(1)}`);
  if (coords.length === 1) coords.push(coords[0]);
  return `M ${coords[0]} ${coords
    .slice(1)
    .map((c) => `L ${c}`)
    .join(" ")}`;
}

/** Convert the client F0 observations into normalised 0–5 pitch levels. */
function learnerPoints(f0: PitchSample[], durationMs: number): PitchContourPoint[] {
  const valid = f0.filter(
    (sample): sample is { tMs: number; hz: number } =>
      sample.hz !== null && Number.isFinite(sample.hz) && sample.hz > 0,
  );
  if (valid.length === 0) return [];
  const hzValues = valid.map((sample) => sample.hz);
  const minHz = Math.min(...hzValues);
  const maxHz = Math.max(...hzValues);
  const span = maxHz - minHz;
  const lastMs = valid[valid.length - 1].tMs;
  const totalMs = durationMs > 0 ? durationMs : lastMs > 0 ? lastMs : 1;
  return valid.map((sample) => ({
    t: Math.min(1, Math.max(0, sample.tMs / totalMs)),
    level: span > 0 ? ((sample.hz - minHz) / span) * MAX_LEVEL : MAX_LEVEL / 2,
  }));
}

const LEVEL_LINES = [0, 1, 2, 3, 4, 5];

function errorTitle(code: PitchRecorderError["code"]): string {
  switch (code) {
    case "MIC_PERMISSION_DENIED":
      return "Microphone access is blocked";
    case "MIC_UNAVAILABLE":
      return "No microphone available";
    case "SPEECH_API_LATENCY_EXCEEDED":
      return "Scoring timed out";
    case "SCORER_UNAVAILABLE":
      return "Scoring is unavailable";
    case "NETWORK":
      return "Connection problem";
  }
}

function errorGuidance(code: PitchRecorderError["code"]): string {
  switch (code) {
    case "MIC_PERMISSION_DENIED":
      return "Allow microphone access in your browser, then try recording again.";
    case "MIC_UNAVAILABLE":
      return "Connect a microphone and try recording again.";
    case "SPEECH_API_LATENCY_EXCEEDED":
      return "We did not get a score in time. Retry scoring this take — your recording is kept for the retry.";
    case "SCORER_UNAVAILABLE":
      return "We could not score this take. No score was recorded.";
    case "NETWORK":
      return "Check your connection and retry scoring.";
  }
}

function isMicError(code: PitchRecorderError["code"]): boolean {
  return code === "MIC_PERMISSION_DENIED" || code === "MIC_UNAVAILABLE";
}

export function PitchRecorder({
  target,
  prompt,
  take,
  evaluating = false,
  verdict = null,
  error = null,
  disabled = false,
  onTake,
  onRetry,
  onDiscard,
}: PitchRecorderProps) {
  const capture = usePitchCapture({ onTake });
  const { text } = useHanzi();
  const { stopPlayback } = capture;
  const previousTakeRef = useRef(take);
  // Stop any take playback when the parent clears the take or replaces it with
  // a different take (e.g. gate "Next drill", speaking "Next prompt") — the
  // Play/Stop control may already be unmounted, so playback must never outlive it.
  useEffect(() => {
    if (previousTakeRef.current === take) return;
    previousTakeRef.current = take;
    stopPlayback();
  }, [stopPlayback, take]);
  const activeError = error ?? capture.error;
  const isRecording = capture.isRecording;
  const controlsLocked = disabled || evaluating;
  const samples = isRecording ? capture.liveF0 : (take?.f0 ?? []);
  const hasPitch = samples.some(
    (sample) => sample.hz !== null && Number.isFinite(sample.hz) && sample.hz > 0,
  );
  const learner = learnerPoints(samples, isRecording ? 0 : (take?.durationMs ?? 0));
  const targetPath = buildContourPath(target);
  const learnerPath = buildContourPath(learner);
  const hasTake = take !== null;

  const handleRecord = () => {
    if (isRecording) return;
    stopPlayback();
    if (hasTake) onDiscard();
    void capture.start();
  };

  const handlePlayToggle = () => {
    if (!take) return;
    if (capture.isPlaying) {
      capture.stopPlayback();
    } else {
      capture.play(take.audio);
    }
  };

  const handleDiscard = () => {
    if (isRecording) {
      capture.discard();
    } else {
      capture.stopPlayback();
    }
    onDiscard();
  };

  const handleRetryCapture = () => {
    void capture.start();
  };

  const renderStatus = () => {
    if (evaluating) {
      return (
        <span className="pitch-recorder__status-line flex-center gap-xs">
          <Spinner size="sm" hidden />
          <span>Scoring…</span>
        </span>
      );
    }
    if (isRecording) {
      return "Recording… Stop when you are done.";
    }
    if (activeError) {
      return "Recording is stopped until this is resolved.";
    }
    if (disabled && !hasTake) {
      return "Recording is locked right now.";
    }
    if (!hasTake) {
      return "Record your voice to compare your pitch with the target contour.";
    }
    if (!hasPitch) {
      return "We couldn't hear a clear pitch — try again closer to the mic.";
    }
    if (verdict) {
      return <p className="font-sm text-primary m-0">{text(verdict.summary)}</p>;
    }
    if (disabled) {
      return "Recording is locked right now.";
    }
    return "Take recorded.";
  };

  return (
    <Box
      variant="card"
      padding="md"
      className={["pitch-recorder flex-col gap-md", isRecording ? "pitch-recorder--recording" : ""]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="pitch-recorder__header flex-col gap-xs">
        <p className="pitch-recorder__prompt font-xl fw-600 text-primary m-0 flex-center gap-xs">
          <Icon name="mic" size={20} aria-hidden />
          <span>{prompt.pinyin}</span>
        </p>
        {prompt.tonePattern && (
          <p className="font-sm text-secondary m-0">Tone pattern: {prompt.tonePattern}</p>
        )}
      </div>

      <div className="pitch-recorder__contour flex-col gap-xs">
        <svg
          className="pitch-recorder__svg"
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          role="presentation"
          aria-hidden="true"
          focusable="false"
        >
          <rect className="pitch-recorder__backdrop" x="0" y="0" width={VB_W} height={VB_H} />
          {LEVEL_LINES.map((level) => (
            <line
              key={`grid-${level}`}
              className="pitch-recorder__grid"
              x1={VB_PAD}
              y1={svgY(level)}
              x2={VB_W - VB_PAD}
              y2={svgY(level)}
            />
          ))}
          <line
            className="pitch-recorder__axis"
            x1={VB_PAD}
            y1={VB_PAD}
            x2={VB_PAD}
            y2={VB_H - VB_PAD}
          />
          {targetPath && <path className="pitch-recorder__contour-target" d={targetPath} />}
          {learnerPath && <path className="pitch-recorder__contour-learner" d={learnerPath} />}
        </svg>
        <div className="pitch-recorder__legend flex-wrap gap-md font-xs text-secondary">
          <span className="flex-center gap-xs">
            <span
              className="pitch-recorder__legend-swatch pitch-recorder__legend-swatch--target"
              aria-hidden="true"
            />
            <span>Target contour (dashed)</span>
          </span>
          <span className="flex-center gap-xs">
            <span
              className="pitch-recorder__legend-swatch pitch-recorder__legend-swatch--learner"
              aria-hidden="true"
            />
            <span>Your pitch (solid)</span>
          </span>
        </div>
      </div>

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="pitch-recorder__status font-sm text-secondary"
      >
        {renderStatus()}
      </div>

      {activeError && (
        <Box
          variant="error"
          padding="sm"
          className="pitch-recorder__error flex-col gap-xs"
          role="alert"
        >
          <p className="pitch-recorder__error-title flex-center gap-xs font-sm fw-600 m-0">
            <Icon name="alert" size={16} aria-hidden />
            <span>{errorTitle(activeError.code)}</span>
          </p>
          <p className="pitch-recorder__error-message font-sm m-0">
            {activeError.message || errorGuidance(activeError.code)}
          </p>
          {isMicError(activeError.code) ? (
            <div className="flex-wrap gap-sm">
              <Button
                variant="secondary"
                size="sm"
                className="pitch-recorder__control"
                onClick={handleRetryCapture}
                disabled={controlsLocked}
              >
                <Icon name="mic" size={16} aria-hidden />
                <span>Try recording again</span>
              </Button>
            </div>
          ) : (
            onRetry && (
              <div className="flex-wrap gap-sm">
                <Button
                  variant="secondary"
                  size="sm"
                  className="pitch-recorder__control"
                  onClick={onRetry}
                  disabled={controlsLocked}
                >
                  <Icon name="refresh" size={16} aria-hidden />
                  <span>Retry scoring</span>
                </Button>
              </div>
            )
          )}
        </Box>
      )}

      <div className="pitch-recorder__controls flex-wrap gap-sm">
        {isRecording ? (
          <Button
            variant="secondary"
            className="pitch-recorder__control"
            onClick={() => capture.stop()}
            disabled={disabled}
          >
            <Icon name="stop" size={16} aria-hidden />
            <span>Stop recording</span>
          </Button>
        ) : (
          <Button
            variant="primary"
            className="pitch-recorder__control"
            onClick={handleRecord}
            disabled={controlsLocked}
          >
            <Icon name="mic" size={16} aria-hidden />
            <span>{hasTake ? "Record again" : "Record"}</span>
          </Button>
        )}
        {hasTake && !isRecording && (
          <>
            <Button
              variant="secondary"
              className="pitch-recorder__control"
              onClick={handlePlayToggle}
              disabled={controlsLocked}
            >
              <Icon name={capture.isPlaying ? "pause" : "play"} size={16} aria-hidden />
              <span>{capture.isPlaying ? "Stop playback" : "Play recording"}</span>
            </Button>
            <Button
              variant="ghost"
              className="pitch-recorder__control"
              onClick={handleDiscard}
              disabled={controlsLocked}
            >
              <Icon name="cross" size={16} aria-hidden />
              <span>Discard</span>
            </Button>
          </>
        )}
      </div>

      {verdict && !evaluating && (
        <div className="pitch-recorder__verdict flex-col gap-xs">
          <ul
            className="pitch-recorder__verdicts flex-col gap-xs m-0 p-0"
            aria-label="Syllable verdicts"
          >
            {verdict.syllables.map((syllable) => {
              const passed = syllable.verdict === "pass";
              return (
                <li
                  key={`${syllable.index}-${syllable.tone}`}
                  className={[
                    "pitch-recorder__syllable flex-center gap-xs",
                    passed ? "pitch-recorder__syllable--pass" : "pitch-recorder__syllable--fail",
                  ].join(" ")}
                >
                  <Icon name={passed ? "check" : "cross"} size={16} aria-hidden />
                  <span className="font-sm fw-600">{text(syllable.label)}</span>
                  <span className="font-xs text-secondary">
                    Tone {syllable.tone} · {passed ? "Pass" : "Needs work"}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Box>
  );
}
