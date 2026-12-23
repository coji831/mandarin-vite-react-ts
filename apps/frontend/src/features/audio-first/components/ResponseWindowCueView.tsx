/**
 * @file features/audio-first/components/ResponseWindowCueView.tsx
 * @description Presentational answer-window cue (Epic 38 / Story 38-7): a spine
 * `Chip` with the countdown as text, a shared `Button` + `Icon` "audio" replay,
 * the audio-failure text fallback and the offline note. No hooks, no services.
 *
 * The one `role="status"` region is mounted empty and filled only on expiry or
 * pause, so the per-second chip text is never announced and focus never moves.
 * No bar, no animation: reduced-motion needs nothing extra.
 */
import { Alert, Chip } from "@coji831/spine-react";
import { Button, Icon } from "shared/components";
import {
  AUDIO_FAILED_TITLE,
  OFFLINE_MESSAGE,
  OFFLINE_TITLE,
  REPLAY_ARIA_LABEL,
  REPLAY_LABEL,
  WINDOW_EXPIRED_ANNOUNCEMENT,
  WINDOW_EXPIRED_LABEL,
  WINDOW_PAUSED_ANNOUNCEMENT,
  WINDOW_PAUSED_LABEL,
} from "../constants";
import type { ResponseWindowState } from "../types";

export type ResponseWindowCueViewProps = {
  state: ResponseWindowState;
  remainingSeconds: number;
  replayAllowed: boolean;
  /** Replay is disabled while audio is synthesising. */
  replayDisabled: boolean;
  onReplay: () => void;
  /** Audio failed: the item's text is shown in its place. */
  audioFailed: boolean;
  fallbackText?: string;
  /** Language tag of the fallback text when it is shown in traditional characters. */
  fallbackLang?: string;
  offline: boolean;
};

function chipLabel(state: ResponseWindowState, remainingSeconds: number): string {
  if (state === "expired") return WINDOW_EXPIRED_LABEL;
  if (state === "paused") return WINDOW_PAUSED_LABEL;
  return `${remainingSeconds} s`;
}

function announcement(state: ResponseWindowState): string {
  if (state === "expired") return WINDOW_EXPIRED_ANNOUNCEMENT;
  if (state === "paused") return WINDOW_PAUSED_ANNOUNCEMENT;
  return "";
}

export function ResponseWindowCueView({
  state,
  remainingSeconds,
  replayAllowed,
  replayDisabled,
  onReplay,
  audioFailed,
  fallbackText,
  fallbackLang,
  offline,
}: ResponseWindowCueViewProps) {
  return (
    <div className="flex-col gap-sm w-full">
      <div className="flex-center gap-sm">
        <Chip variant="surface" size="sm" label={chipLabel(state, remainingSeconds)} />
        {replayAllowed ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={onReplay}
            disabled={replayDisabled}
            aria-label={REPLAY_ARIA_LABEL}
          >
            <Icon name="audio" size={16} aria-hidden />
            <span>{REPLAY_LABEL}</span>
          </Button>
        ) : null}
        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {announcement(state)}
        </p>
      </div>
      {audioFailed ? (
        <Alert tone="warn" title={AUDIO_FAILED_TITLE}>
          {fallbackText ? (
            <span lang={fallbackLang} className="font-2xl fw-600">
              {fallbackText}
            </span>
          ) : null}
        </Alert>
      ) : null}
      {offline ? (
        <Alert tone="info" title={OFFLINE_TITLE}>
          {OFFLINE_MESSAGE}
        </Alert>
      ) : null}
    </div>
  );
}
