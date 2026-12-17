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
 * `setConsentStatus`.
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
 * Persist the learner's choice. Storage blocked/read-only fails silently: the
 * choice cannot persist, so the default-deny posture stands.
 */
export function setConsentStatus(status: ErrorCaptureConsentChoice): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY, status);
  } catch {
    // Storage unavailable/blocked — nothing can be persisted; capture stays denied.
  }
}
