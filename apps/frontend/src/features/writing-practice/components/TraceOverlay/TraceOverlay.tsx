/**
 * @file TraceOverlay.tsx
 * @description Freehand drawing surface laid over the CharacterStrokePlayer canvas (Epic 36 / 36-3).
 * Pure projection of `strokes`; pointer events are forwarded to the owner hook. Points are
 * normalised to a 0-100 viewBox and only ever drawn, never compared with stroke data.
 * Not a state holder: the strokes live in `useTraceCycle`.
 */
import type { PointerEvent } from "react";
import { OVERLAY_LABEL } from "../../constants/copy";
import type { TracePoint, TraceStroke } from "../../types";
import "./TraceOverlay.css";

export type TraceOverlayProps = {
  strokes: TraceStroke[];
  /** When false the overlay is display-only (reveal and grade steps). */
  interactive: boolean;
  onBegin: (point: TracePoint) => void;
  onExtend: (point: TracePoint) => void;
  onEnd: () => void;
};

function toPoint(e: PointerEvent<SVGSVGElement>): TracePoint {
  const rect = e.currentTarget.getBoundingClientRect();
  const width = rect.width || 1;
  const height = rect.height || 1;
  return {
    x: Math.min(100, Math.max(0, ((e.clientX - rect.left) / width) * 100)),
    y: Math.min(100, Math.max(0, ((e.clientY - rect.top) / height) * 100)),
  };
}

export function TraceOverlay({
  strokes,
  interactive,
  onBegin,
  onExtend,
  onEnd,
}: TraceOverlayProps) {
  return (
    <svg
      className={`absolute top-0 trace-overlay${interactive ? " trace-overlay--active" : ""}`}
      viewBox="0 0 100 100"
      role="img"
      aria-label={OVERLAY_LABEL}
      data-testid="trace-overlay"
      onPointerDown={
        interactive
          ? (e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              onBegin(toPoint(e));
            }
          : undefined
      }
      onPointerMove={interactive ? (e) => onExtend(toPoint(e)) : undefined}
      onPointerUp={interactive ? onEnd : undefined}
      onPointerCancel={interactive ? onEnd : undefined}
    >
      {strokes.map((stroke, i) => (
        <polyline
          key={i}
          className="trace-overlay__stroke"
          points={stroke.map((p) => `${p.x},${p.y}`).join(" ")}
        />
      ))}
    </svg>
  );
}
