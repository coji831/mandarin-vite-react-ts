/**
 * @file features/audio-first/components/AudioFirstHostNotes.tsx
 * @description Host-owned live region and offline note for the audio-first session
 * (Epic 38 / Story 38-7). The host mounts it for the whole session, so the
 * `role="status"` region is never unmounted when the answer window ends and the cue
 * leaves; the expiry message reaches assistive tech through it. The offline note
 * shows here whenever the cue is not on screen (the result step), so a disabled
 * rating control always has a visible reason. Props only; no hooks or services.
 */
import { Alert } from "@coji831/spine-react";
import { OFFLINE_MESSAGE, OFFLINE_TITLE } from "../constants";

export type AudioFirstHostNotesProps = {
  /** Message spoken through the live region; empty keeps the region quiet. */
  announcement: string;
  /** Show the offline note (the host passes true only while the cue is hidden). */
  showOffline: boolean;
};

export function AudioFirstHostNotes({ announcement, showOffline }: AudioFirstHostNotesProps) {
  return (
    <>
      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </p>
      {showOffline ? (
        <Alert tone="info" title={OFFLINE_TITLE}>
          {OFFLINE_MESSAGE}
        </Alert>
      ) : null}
    </>
  );
}
