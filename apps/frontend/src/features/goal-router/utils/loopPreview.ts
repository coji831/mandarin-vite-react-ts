/**
 * @file utils/loopPreview.ts
 * @description Pure formatting helpers for the goal-router preview step
 * (Epic 35 / Story 35-14). Every value shown is derived from the server's
 * `LoopPreview` (`composition[].min/max`, `sampleItems[]`) — band targets are
 * never fabricated client-side.
 */
import type { LoopPreviewBand } from "@mandarin/shared-types";
import { SKILL_MODE_LABELS } from "../constants";

/** Format a 0–1 share as a bare percentage number (one decimal only when needed). */
function percentValue(fraction: number): string {
  if (!Number.isFinite(fraction) || fraction <= 0) return "0";
  const percent = Math.round(fraction * 1000) / 10;
  return Number.isInteger(percent) ? `${percent}` : percent.toFixed(1);
}

/**
 * Format a band bound (0–1 share) as a percentage string. Whole percentages
 * print without a decimal; fractional ones keep one decimal so the displayed
 * value stays the server's value.
 */
export function formatBandPercent(fraction: number): string {
  return `${percentValue(fraction)}%`;
}

/** `"Listening & speaking 40–50%"` — the server band range as text. */
export function bandRangeLabel(band: LoopPreviewBand): string {
  const min = percentValue(band.min);
  const max = percentValue(band.max);
  const range = min === max ? `${min}%` : `${min}–${max}%`;
  return `${SKILL_MODE_LABELS[band.skillMode]} ${range}`;
}
