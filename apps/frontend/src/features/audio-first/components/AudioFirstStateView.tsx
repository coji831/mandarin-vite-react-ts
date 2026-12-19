/**
 * @file features/audio-first/components/AudioFirstStateView.tsx
 * @description Closed non-populated states for the audio-first session surfaces
 * (Epic 38 / Story 38-7): loading (spine `Skeleton`), empty (spine `Empty`) and
 * error (spine `Alert` with retry). Props only; no hooks or services.
 */
import { Alert, Empty, Skeleton } from "@coji831/spine-react";
import {
  EMPTY_DESCRIPTION,
  EMPTY_TITLE,
  ERROR_RETRY_LABEL,
  ERROR_TITLE,
  LOADING_LABEL,
} from "../constants";
import type { AudioFirstSurfaceState } from "../types";

export type AudioFirstStateViewProps = {
  state: AudioFirstSurfaceState;
  /** Error detail shown under the title. */
  message?: string;
  onRetry?: () => void;
};

export function AudioFirstStateView({ state, message, onRetry }: AudioFirstStateViewProps) {
  if (state === "loading") {
    return (
      <div className="flex-col gap-sm w-full" aria-busy="true" aria-label={LOADING_LABEL}>
        <Skeleton variant="card" />
        <Skeleton variant="card" height="calc(var(--space-2xl) + var(--space-md))" />
      </div>
    );
  }
  if (state === "empty") {
    return <Empty title={EMPTY_TITLE} description={EMPTY_DESCRIPTION} />;
  }
  return (
    <Alert
      tone="error"
      title={ERROR_TITLE}
      action={onRetry ? { label: ERROR_RETRY_LABEL, onClick: onRetry } : undefined}
    >
      {message}
    </Alert>
  );
}
