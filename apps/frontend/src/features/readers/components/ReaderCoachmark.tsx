/**
 * @file ReaderCoachmark.tsx
 * @description First-visit coachmark above the first sentence: "Tap any character
 * for Pinyin & audio" (Epic 39 / Story 39-5, AC8).
 *
 * Reader-local on purpose: not a Tooltip, not an Alert. It sits inline in the
 * reading region, so it never overlays text. The dismiss control is labelled
 * "Dismiss tip" and the dismissal is persisted through `readingStore`
 * (`coachmarkDismissed`, a guest-persisted slice). Nothing renders until the
 * store has hydrated, so a dismissed tip never flashes on reload.
 */
import { Button } from "@coji831/spine-react";
import { useReadingStore } from "../stores";
import "./ReaderCoachmark.css";

export const COACHMARK_TEXT = "Tap any character for Pinyin & audio";

export function ReaderCoachmark() {
  const dismissed = useReadingStore((s) => s.coachmarkDismissed);
  const hydrated = useReadingStore((s) => s.coachmarkHydrated);
  const dismiss = useReadingStore((s) => s.dismissCoachmark);

  if (!hydrated || dismissed) return null;

  return (
    <div
      className="reader-coachmark flex-align-center gap-sm p-sm border-1 border-primary-border"
      role="note"
    >
      <p className="font-sm text-primary m-0">{COACHMARK_TEXT}</p>
      <Button variant="ghost" size="sm" onClick={dismiss} className="shrink-0">
        Dismiss tip
      </Button>
    </div>
  );
}
