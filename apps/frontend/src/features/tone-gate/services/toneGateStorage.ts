/**
 * @file features/tone-gate/services/toneGateStorage.ts
 * @description Resumable tone-gate progress storage (Epic 31 Story 31-8).
 *
 * One device-local key (`pinyinpal.toneGate.v1`) holds the wizard's step and
 * drill index so a reload resumes mid-gate ("Drill N of 20"). It is cleared
 * only on a server-confirmed pass. No audio, no score, no pass flag is ever
 * stored here — the pass is read from `GET /v1/tone-gate/status`, and raw audio
 * is ephemeral (F-02).
 *
 * Resumability is best-effort: unreadable storage degrades to `null`, and a
 * failed write is swallowed so the wizard still runs for the current visit.
 */
import type { ToneGateProgress } from "../types";

/** The one device-local key for resumable gate progress. */
export const TONE_GATE_STORAGE_KEY = "pinyinpal.toneGate.v1";

function isStep(value: unknown): value is 1 | 2 | 3 {
  return value === 1 || value === 2 || value === 3;
}

/** Read the resumable progress; corrupt, partial, or absent values degrade to `null`. */
export function readToneGateProgress(): ToneGateProgress | null {
  try {
    const raw = localStorage.getItem(TONE_GATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const { step, drillIndex } = parsed as { step?: unknown; drillIndex?: unknown };
    if (!isStep(step)) return null;
    if (typeof drillIndex !== "number" || !Number.isInteger(drillIndex) || drillIndex < 0) {
      return null;
    }
    return { step, drillIndex };
  } catch {
    return null;
  }
}

/** Save resumable progress. Storage failures are swallowed (best-effort resume). */
export function saveToneGateProgress(progress: ToneGateProgress): void {
  try {
    localStorage.setItem(TONE_GATE_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage unavailable — the wizard still works for this visit.
  }
}

/** Clear the resumable progress (after a server-confirmed pass). */
export function clearToneGateProgress(): void {
  try {
    localStorage.removeItem(TONE_GATE_STORAGE_KEY);
  } catch {
    // Storage unavailable — there is nothing to clear.
  }
}
