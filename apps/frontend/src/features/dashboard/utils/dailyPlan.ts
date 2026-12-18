/**
 * @file utils/dailyPlan.ts
 * @description Pure formatting helpers for the dashboard daily-plan strip
 * (Epic 35 / Story 35-8). Everything rendered is derived from the server's
 * `StudyQueueResponse` (`bands[].ratio`, `blocks[].items`) — the midpoint
 * anchors (45 / 42.5 / 12.5) are never fabricated client-side.
 */
import type { StudyQueueBand, StudyQueueResponse } from "@mandarin/shared-types";
import { DEGRADED_NOTE_PREFIX, SKILL_MODE_LABELS, WRITING_SUBSET_SUFFIX } from "../constants";

/**
 * Format a server band ratio (0–1) as a percentage string. Whole percentages
 * print without a decimal; fractional ones keep one decimal so the displayed
 * value stays the server's value (e.g. 17/40 → "42.5%").
 */
export function formatBandPercent(ratio: number): string {
  if (!Number.isFinite(ratio) || ratio <= 0) return "0%";
  const percent = Math.round(ratio * 1000) / 10;
  return Number.isInteger(percent) ? `${percent}%` : `${percent.toFixed(1)}%`;
}

/** `"Listening & speaking 45%"` — the band value as text. */
export function bandValueLabel(band: Pick<StudyQueueBand, "skillMode" | "ratio">): string {
  return `${SKILL_MODE_LABELS[band.skillMode]} ${formatBandPercent(band.ratio)}`;
}

/** Band meta `Chip` label: the writing band names the official subset. */
export function bandChipLabel(band: Pick<StudyQueueBand, "skillMode" | "ratio">): string {
  const base = bandValueLabel(band);
  return band.skillMode === "writing" ? `${base}${WRITING_SUBSET_SUFFIX}` : base;
}

/** Total items the learner will actually see across the queue blocks. */
export function totalPlanItems(plan: Pick<StudyQueueResponse, "blocks">): number {
  return plan.blocks.reduce((total, block) => total + block.items.length, 0);
}

/** `"1 item"` / `"20 items"` — the item-count chip label. */
export function itemCountLabel(count: number): string {
  return count === 1 ? "1 item" : `${count} items`;
}

/**
 * Degraded edge note: a text note (not an error) that names the server's band
 * values verbatim. Bands are never replaced by the anchor targets.
 */
export function degradedBandNote(bands: readonly StudyQueueBand[]): string {
  const values = bands.map((band) => bandValueLabel(band)).join(", ");
  return `${DEGRADED_NOTE_PREFIX}${values}.`;
}
