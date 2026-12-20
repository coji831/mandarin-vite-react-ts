/**
 * @file PivotPreviewPanel.tsx
 * @description One-time preview of clean-hanzi mode on the reading route (Epic 40 / Story 40-6).
 *
 * Shown only when the server reports the learner eligible and not yet acknowledged.
 * `Switch to clean hànzi` confirms (the page acknowledges, then refreshes the passage);
 * `Not yet` dismisses for this view only and writes nothing. `error` is the status
 * load failing: a retry, and the reader stays pre-pivot.
 *
 * Spine components are imported at the call site, not through the shared barrel.
 */
import { Alert, Button, Card } from "@coji831/spine-react";

export type PivotPreviewPanelProps =
  | {
      state: "preview";
      /** True while the acknowledgment is in flight. */
      confirming: boolean;
      onConfirm: () => void;
      onDismiss: () => void;
    }
  | {
      state: "error";
      onRetry: () => void;
    }
  | {
      /** The acknowledgment POST failed; the status itself loaded. Retry re-sends it. */
      state: "acknowledge-error";
      onRetry: () => void;
    };

export function PivotPreviewPanel(props: PivotPreviewPanelProps) {
  if (props.state === "error") {
    return (
      <Alert tone="error" title="Could not load your reader status">
        The passage stays in its current mode until it loads.
        <Button variant="secondary" size="sm" onClick={props.onRetry}>
          Try again
        </Button>
      </Alert>
    );
  }

  if (props.state === "acknowledge-error") {
    return (
      <Alert tone="error" title="Could not switch to clean hànzi">
        Your reading mode is unchanged. Try switching again.
        <Button variant="secondary" size="sm" onClick={props.onRetry}>
          Try switching again
        </Button>
      </Alert>
    );
  }

  return (
    <div className="flex-col gap-sm">
      <Card
        title="Try clean hànzi mode"
        supportingText="Passages show characters only. Tap any word to see its pinyin and meaning."
      />
      <div className="flex-align-center flex-wrap gap-sm">
        <Button variant="primary" size="md" loading={props.confirming} onClick={props.onConfirm}>
          Switch to clean hànzi
        </Button>
        <Button variant="ghost" size="md" onClick={props.onDismiss}>
          Not yet
        </Button>
      </div>
    </div>
  );
}
