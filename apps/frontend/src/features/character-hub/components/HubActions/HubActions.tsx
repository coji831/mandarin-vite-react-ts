/**
 * @file HubActions.tsx
 * @description Character Detail Hub — Action buttons (Phase 1 minimal)
 * Story 18.5: Character Detail Hub (Phase 1 Minimal)
 *
 * Single "Save to Review" and "Mark Learned" buttons per Phase 1 wireframe.
 * The loading, success and retry state lives in `useHubActions`, which calls useReview
 * (cross-cutting). This component owns only the guest gate and the projection.
 */

import { Button, Icon } from "shared/components";
import { useAuth } from "features/auth";
import { useHubActions } from "../../hooks/useHubActions";

type HubActionsProps = {
  character: string;
};

export function HubActions({ character }: HubActionsProps) {
  const {
    isSaving,
    saved,
    isMarking,
    marked,
    error,
    handleSaveToReview,
    handleMarkLearned,
    handleRetry,
  } = useHubActions(character);
  const { isAuthenticated } = useAuth();

  // Bug 2: these actions are backed by a stub (no backend call) — showing
  // "✅ Saved!"/"✓ Learned!" to guests would be fake success. Hide the
  // registered-only actions for guests entirely (the mnemonic tab already
  // carries the sign-in upsell within this modal).
  if (!isAuthenticated) return null;

  return (
    <div className="flex-col items-center gap-xs">
      <div className="flex-center gap-sm">
        <Button
          variant="primary"
          size="sm"
          onClick={handleSaveToReview}
          loading={isSaving}
          disabled={saved}
        >
          {saved ? (
            <>
              <Icon name="check" size={16} aria-hidden /> Saved!
            </>
          ) : (
            <>
              <Icon name="save" size={16} aria-hidden /> Save to Review
            </>
          )}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleMarkLearned}
          loading={isMarking}
          disabled={marked}
        >
          <Icon name="check" size={16} aria-hidden />
          {marked ? "Learned!" : "Mark Learned"}
        </Button>
      </div>
      {error && (
        <div className="flex items-center gap-xs">
          <p className="font-xs text-error m-0">{error}</p>
          <Button variant="ghost" size="sm" onClick={handleRetry}>
            Retry
          </Button>
        </div>
      )}
    </div>
  );
}
