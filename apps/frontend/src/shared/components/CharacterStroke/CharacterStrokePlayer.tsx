/**
 * @file CharacterStrokePlayer.tsx
 * @description Shared stroke animation player composing canvas, controls, and extras
 * Story 18.4: Stroke Order Reference & Animations
 *
 * Composes AnimationCanvas + inline controls + stroke info + optional extras.
 * Owns useHanziWriter internally — consumers do not call it directly.
 *
 * Mode "full": complete experience with speed slider, stroke breakdown, rules
 * Mode "mini": compact player for embedding (e.g. Character Hub)
 *
 * Extracted from features/foundations to shared/components/CharacterStroke.
 * Epic 51 / Story 51-7: `onStrokeCount` reports the character's stroke total once its stroke data has loaded, so a
 * consumer can compare a learner's strokes with it (the write step). It never fires while the data is missing.
 * Epic 55 / Story 55-11: `onLoadError` fires once when the stroke data fails to load, so the writing frame can offer
 * the self-grade fallback.
 */

import { useEffect, useRef } from "react";
import { Box } from "@coji831/spine-react";
import { Button, Icon } from "shared/components";
import { useAudioItemPlayback } from "shared/hooks";
import { openHub } from "shared/store";
import { AnimationCanvas } from "./AnimationCanvas";
import "./CharacterStrokePlayer.css";
import { useHanziWriter } from "../../hooks/useHanziWriter";

export type CharacterStrokeMode = "full" | "mini";

export type CharacterStrokePlayerProps = {
  /** The Chinese character to animate */
  character: string;
  /** Display variant: "full" (default) or "mini" */
  mode?: CharacterStrokeMode;
  /** Font utility class for the placeholder character (e.g. "font-3xl", "font-5xl") */
  placeholderSize?: string;
  /** Animate on load (default true). False renders the still ghost outline. */
  autoPlay?: boolean;
  /** Additional class names */
  className?: string;
  /** Called once with the stroke total when the character's stroke data has loaded. */
  onStrokeCount?: (totalStrokes: number) => void;
  /** Called once when the stroke data fails to load (no data for this character). */
  onLoadError?: () => void;
};

export function CharacterStrokePlayer({
  character,
  mode = "full",
  placeholderSize,
  autoPlay = true,
  className = "",
  onStrokeCount,
  onLoadError,
}: CharacterStrokePlayerProps) {
  const {
    canvasRef,
    isReady,
    error,
    currentStroke,
    totalStrokes,
    isPlaying,
    speed,
    strokePaths,
    appliedRules,
    handlePlay,
    handlePause,
    handleStepBack,
    handleStepForward,
    handleSpeedChange,
    handleStrokeSelect,
  } = useHanziWriter(character, autoPlay);

  // A ref keeps an inline callback from re-firing the effect on every render.
  const strokeCountRef = useRef(onStrokeCount);
  strokeCountRef.current = onStrokeCount;
  useEffect(() => {
    if (isReady && totalStrokes > 0) strokeCountRef.current?.(totalStrokes);
  }, [isReady, totalStrokes]);

  const loadErrorRef = useRef(onLoadError);
  loadErrorRef.current = onLoadError;
  useEffect(() => {
    if (error) loadErrorRef.current?.();
  }, [error]);

  const { play } = useAudioItemPlayback();
  // ── Mini mode: compact player for embedding ──────────────────────

  if (mode === "mini") {
    return (
      <div className={`flex-col-center gap-xs ${className}`}>
        {/* Canvas */}
        <AnimationCanvas
          canvasRef={canvasRef}
          isReady={isReady}
          error={error}
          character={character}
          onClick={() =>
            openHub({ entityType: "character", entityId: character, label: character })
          }
          placeholderSize={placeholderSize ?? "font-5xl"}
        />

        {/* Stroke info */}
        <span className="font-xs text-muted">
          {isReady && totalStrokes > 0
            ? isPlaying
              ? "Animating..."
              : `Stroke ${currentStroke} of ${totalStrokes}`
            : "Loading..."}
        </span>

        {/* Controls row: step back, play/pause, step forward */}
        <div className="csp-controls-row flex items-center">
          <Button
            variant="control"
            size="sm"
            className="csp-ctrl-btn"
            onClick={handleStepBack}
            disabled={!isReady || currentStroke <= 0}
            title="Step back"
            aria-label="Step back"
          >
            <Icon name="chevron-left" size={16} aria-hidden />
          </Button>
          {isPlaying ? (
            <Button
              variant="ghost-primary"
              size="sm"
              className="csp-ctrl-btn csp-ctrl-play bg-primary-bg"
              onClick={handlePause}
              disabled={!isReady}
              title="Pause"
              aria-label="Pause"
            >
              <Icon name="pause" size={16} aria-hidden />
            </Button>
          ) : (
            <Button
              variant="ghost-primary"
              size="sm"
              className="csp-ctrl-btn csp-ctrl-play bg-primary-bg"
              onClick={handlePlay}
              disabled={!isReady}
              title="Play stroke"
              aria-label="Play stroke animation"
            >
              <Icon name="play" size={16} aria-hidden />
            </Button>
          )}
          <Button
            variant="control"
            size="sm"
            className="csp-ctrl-btn"
            onClick={handleStepForward}
            disabled={!isReady || currentStroke >= totalStrokes}
            title="Step forward"
            aria-label="Step forward"
          >
            <Icon name="chevron-right" size={16} aria-hidden />
          </Button>
        </div>
      </div>
    );
  }

  // ── Full mode: complete experience ───────────────────────────────

  return (
    <div className={`flex-col-center gap-xs ${className}`}>
      {/* Character info — above canvas */}
      <div className="flex-center gap-sm p-xs">
        <span className="font-2xl fw-700 text-primary">{character}</span>

        <Button
          variant="icon"
          onClick={() => play(character)}
          title={`Play ${character}`}
          aria-label={`Play pronunciation for ${character}`}
        >
          <Icon name="audio" size={16} aria-hidden />
        </Button>

        <span className="font-xs font-italic text-muted">
          {isReady && totalStrokes > 0
            ? isPlaying
              ? "Animating..."
              : `Stroke ${currentStroke} of ${totalStrokes}`
            : "Loading..."}
        </span>
      </div>

      {/* Canvas */}
      <AnimationCanvas
        canvasRef={canvasRef}
        isReady={isReady}
        error={error}
        character={character}
        onClick={() => openHub({ entityType: "character", entityId: character, label: character })}
        placeholderSize={placeholderSize ?? "font-3xl"}
      />

      {/* Error fallback */}
      {error && (
        <Box variant="surface" padding="xs" className="font-xs text-error text-center radius-sm">
          <span>
            <Icon name="cross" size={16} aria-hidden /> {error}
          </span>
          <span className="text-muted"> — Character outline still available</span>
        </Box>
      )}

      {/* Open in Character Hub */}
      <Button
        variant="secondary"
        size="sm"
        onClick={() => openHub({ entityType: "character", entityId: character, label: character })}
        aria-label="Open in Character Detail Hub"
      >
        <Icon name="book" size={16} aria-hidden /> Open in Character Hub
      </Button>

      {/* Controls */}
      <div className="flex-center gap-xs flex-wrap">
        <Button
          variant="ghost-primary"
          size="sm"
          className="anim-control-btn text-primary disabled:op-40"
          onClick={isPlaying ? handlePause : handlePlay}
          disabled={!isReady}
          title={isPlaying ? "Pause" : "Play"}
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? (
            <Icon name="pause" size={16} aria-hidden />
          ) : (
            <Icon name="play" size={16} aria-hidden />
          )}
        </Button>
        <Button
          variant="control"
          size="sm"
          className="anim-control-btn"
          onClick={handleStepBack}
          disabled={!isReady || currentStroke <= 0}
          title="Step back"
          aria-label="Step back"
        >
          <Icon name="chevron-left" size={16} aria-hidden />
        </Button>
        <Button
          variant="control"
          size="sm"
          className="anim-control-btn"
          onClick={handleStepForward}
          disabled={!isReady || currentStroke >= totalStrokes}
          title="Step forward"
          aria-label="Step forward"
        >
          <Icon name="chevron-right" size={16} aria-hidden />
        </Button>
        <span className="font-xs text-muted">
          {isReady ? `${currentStroke} / ${totalStrokes}` : "—"}
        </span>
      </div>

      {/* Speed slider */}
      <div className="flex-center gap-xs">
        <label htmlFor="stroke-speed" className="font-xs text-muted">
          Speed:
        </label>
        <input
          id="stroke-speed"
          type="range"
          min="0.25"
          max="3"
          step="0.25"
          value={speed}
          onChange={handleSpeedChange}
          className="stroke-speed-slider"
          aria-label="Animation speed"
        />
        <span className="font-xs text-muted">{speed}x</span>
      </div>

      {/* Breakdown */}
      <div className="flex-center flex-wrap gap-xs">
        {strokePaths.length > 0 &&
          strokePaths.map((_, idx) => (
            <Button
              key={idx}
              variant={idx === currentStroke - 1 ? "primary" : "control"}
              size="sm"
              className="anim-control-btn"
              onClick={() => handleStrokeSelect(idx + 1)}
              disabled={!isReady}
              title={`Stroke ${idx + 1}`}
              aria-label={`Go to stroke ${idx + 1}`}
            >
              {idx + 1}
            </Button>
          ))}
      </div>

      {/* Rules */}
      {appliedRules.length > 0 && (
        <div className="flex-center flex-wrap gap-xs p-xs">
          {appliedRules.map((rule) => (
            <span key={rule} className="font-xs text-muted">
              {rule}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
