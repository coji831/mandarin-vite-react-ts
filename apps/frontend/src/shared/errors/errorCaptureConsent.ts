/**
 * @file shared/errors/errorCaptureConsent.ts
 * @description Consent state for anonymous, PII-safe client error capture
 * (Epic 33 / Story 33-6; architect D16, UIUX D-5).
 *
 * Default-deny (EDPB Art 5(3), Consent Mode Basic):
 * - localStorage key `mandarin:error-capture-consent:v1`
 * - stored values `"granted" | "denied"`
 * - absent (or unrecognised) = `"undecided"` = deny
 * - storage read throws / unavailable = `"denied"` (no banner, no capture)
 *
 * Consent is read at event time by `captureClientError` — there is no
 * pre-consent buffer or queue: no data leaves the browser before a choice.
 * The consent banner surface (33-7) hosts the two-button choice and calls
 * `setConsentStatus`, which returns whether the choice actually persisted —
 * a blocked/failed write returns `false` so the host treats it as denied
 * (UIUX D-5) instead of falsely reporting consent as granted.
 */

/** localStorage key holding the learner's permanent consent choice. */
export const ERROR_CAPTURE_CONSENT_STORAGE_KEY = "mandarin:error-capture-consent:v1";

/** Effective consent state: `undecided` behaves exactly like deny for capture. */
export type ErrorCaptureConsentStatus = "undecided" | "granted" | "denied";

/** A persisted choice — `undecided` is never written. */
export type ErrorCaptureConsentChoice = Exclude<ErrorCaptureConsentStatus, "undecided">;

function isConsentChoice(value: unknown): value is ErrorCaptureConsentChoice {
  return value === "granted" || value === "denied";
}

/**
 * Read the current consent state. Storage unavailable, blocked or throwing
 * degrades to `"denied"` (default-deny, banner hidden — UIUX D-5).
 */
export function getConsentStatus(): ErrorCaptureConsentStatus {
  try {
    if (typeof localStorage === "undefined") return "denied";
    const value = localStorage.getItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY);
    return isConsentChoice(value) ? value : "undecided";
  } catch {
    return "denied";
  }
}

/**
 * Persist the learner's choice and report whether it took effect. Storage
 * blocked/read-only (throw or silent no-op write) returns `false`: the choice
 * cannot persist, so the default-deny posture stands (UIUX D-5).
 *
 * @returns `true` only when the choice is readable back from storage.
 */
export function setConsentStatus(status: ErrorCaptureConsentChoice): boolean {
  try {
    if (typeof localStorage === "undefined") return false;
    localStorage.setItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY, status);
    // Verify the write: some blocked Storage implementations no-op silently.
    return getConsentStatus() === status;
  } catch {
    // Storage unavailable/blocked — nothing can be persisted; capture stays denied.
    return false;
  }
}
