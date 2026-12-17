/**
 * @file shared/errors/globalErrorCapture.ts
 * @description Installs the global uncaught-error listeners once
 * (Epic 33 / Story 33-6; architect D15).
 *
 * `window` `error` and `unhandledrejection` handlers forward to
 * `captureClientError`, which owns the consent gate, PII scrubbing, dedupe
 * and session cap. Installation is guarded so React StrictMode double-invoked
 * effects cannot register duplicate listeners, and both handlers never throw
 * (an exception inside a global handler would otherwise feed back into the
 * `error` event itself).
 */
import { captureClientError } from "./clientErrorCapture";

let installed = false;

function handleWindowError(event: ErrorEvent): void {
  try {
    captureClientError(event.error ?? event.message, "error");
  } catch {
    // Global handlers must never throw.
  }
}

function handleUnhandledRejection(event: PromiseRejectionEvent): void {
  try {
    captureClientError(event.reason, "unhandledrejection");
  } catch {
    // Global handlers must never throw.
  }
}

/**
 * Install the `window` `error` + `unhandledrejection` listeners. Idempotent:
 * the second and later calls are no-ops (StrictMode guard).
 */
export function installGlobalErrorCapture(): void {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("error", handleWindowError);
  window.addEventListener("unhandledrejection", handleUnhandledRejection);
}

/**
 * TEST-ONLY: remove the installed listeners and reset the guard so tests can
 * re-drive installation. Not used in production code paths.
 */
export function __resetGlobalErrorCapture(): void {
  if (installed && typeof window !== "undefined") {
    window.removeEventListener("error", handleWindowError);
    window.removeEventListener("unhandledrejection", handleUnhandledRejection);
  }
  installed = false;
}
