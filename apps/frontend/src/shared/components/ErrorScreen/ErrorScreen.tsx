/**
 * ErrorScreen Component
 * Component Reorganization: Renamed from QuizError
 *
 * Generic error state display for any failure scenario.
 * Shows error icon, configurable title, error message, and retry button.
 *
 * Story 33-6: additive `headingLevel` (default "h2" keeps in-section usages
 * unchanged; the root AppErrorBoundary fallback renders the page's one `h1`)
 * and `retryLabel` (default "Try Again"; the root fallback says "Reload page").
 * The ⚠️ emoji was replaced by the shared `Icon` (alert) and the message block
 * is announced via `role="alert"` (SC 4.1.3).
 */

import { Button, Icon } from "shared/components";
import "./ErrorScreen.css";

export { ErrorScreen };

type ErrorScreenProps = {
  error: string;
  onRetry: () => void;
  title?: string;
  /** Heading element level. Defaults to "h2" for in-section error states. */
  headingLevel?: "h1" | "h2";
  /** Retry button label. Defaults to "Try Again". */
  retryLabel?: string;
};

function ErrorScreen({
  error,
  onRetry,
  title = "Something went wrong",
  headingLevel: Heading = "h2",
  retryLabel = "Try Again",
}: ErrorScreenProps) {
  return (
    <div className="error-screen flex-col-center text-center gap-lg p-2xl">
      <Icon name="alert" size={24} aria-hidden className="text-error" />
      <Heading className="text-error font-2xl fw-600 tracking-tight">{title}</Heading>
      <p className="error-screen__message text-tertiary font-md lh-normal" role="alert">
        {error}
      </p>
      <Button variant="primary" onClick={onRetry} size="md">
        {retryLabel}
      </Button>
    </div>
  );
}
