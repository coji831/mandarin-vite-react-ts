/**
 * @file shared/errors/index.ts
 * @description Barrel for the Epic 33 client error-capture modules.
 * Re-exports only — no logic lives here.
 */
export { AppErrorBoundary } from "./AppErrorBoundary";
export type { AppErrorBoundaryProps } from "./AppErrorBoundary";
export { captureClientError } from "./clientErrorCapture";
export type { ClientErrorPayload, ClientErrorSource } from "./clientErrorCapture";
export {
  ERROR_CAPTURE_CONSENT_STORAGE_KEY,
  getConsentStatus,
  setConsentStatus,
} from "./errorCaptureConsent";
export type { ErrorCaptureConsentChoice, ErrorCaptureConsentStatus } from "./errorCaptureConsent";
export { installGlobalErrorCapture } from "./globalErrorCapture";
