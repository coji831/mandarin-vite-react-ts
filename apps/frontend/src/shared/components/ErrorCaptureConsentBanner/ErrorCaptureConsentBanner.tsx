/**
 * @file shared/components/ErrorCaptureConsentBanner/ErrorCaptureConsentBanner.tsx
 * @description Inline consent banner for anonymous, PII-safe client error
 * capture (Epic 33 / Story 33-7; UIUX Surface 2, D-2 / D-5 / D-6).
 *
 * Presentational only: the host (`AppLayout`) decides whether to render the
 * banner (only while consent is `undecided`) and persists the learner's choice
 * via `errorCaptureConsent.ts`. No storage read, no hooks, no capture logic.
 *
 * Spine `Alert` (`tone="info"`) supplies `role="status"` + `aria-live="polite"`.
 * The two buttons sit in a sibling action row below the Alert rather than in
 * its children (Alert wraps children in a `<p>`); no `action`, no `onDismiss` —
 * the explicit Allow / No thanks pair is the only choice.
 *
 * Spacing lives in `ErrorCaptureConsentBanner.css`: the root and action row
 * carry BEM hooks, and the stylesheet compacts both below the narrow breakpoint.
 */
import { Alert } from "@coji831/spine-react";
import { Button } from "shared/components";
import "./ErrorCaptureConsentBanner.css";

export type ErrorCaptureConsentBannerProps = {
  onAllow: () => void;
  onDecline: () => void;
};

export function ErrorCaptureConsentBanner({ onAllow, onDecline }: ErrorCaptureConsentBannerProps) {
  return (
    <div className="error-capture-consent-banner flex-col shrink-0">
      <Alert tone="info" title="Help improve PinyinPal">
        Share anonymous crash details (error type, page, request ID) so we can fix problems faster.
        No account details or text you type are ever included.
      </Alert>
      <div className="error-capture-consent-banner__actions flex flex-wrap">
        <Button variant="primary" size="md" onClick={onAllow}>
          Allow error reports
        </Button>
        <Button variant="ghost" size="md" onClick={onDecline}>
          No thanks
        </Button>
      </div>
    </div>
  );
}
