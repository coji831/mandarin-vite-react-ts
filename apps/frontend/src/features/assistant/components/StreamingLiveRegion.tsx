/**
 * StreamingLiveRegion.tsx
 * Epic 43 / Story 43-08 — the polite live region for the assistant. It is given text only once, when a
 * turn completes (`done`), so the completed reply is announced once. Streamed tokens never reach it,
 * which keeps per-token text out of the screen reader. Visually hidden.
 *
 * Local stand-in for a spine export (spine gap, D7). Swap for spine's live region once it ships.
 */
import "./AssistantChat.css";
import { useHanzi } from "shared/hooks";

export interface StreamingLiveRegionProps {
  /** The completed assistant reply, or null before any turn has completed. */
  message: string | null;
}

export function StreamingLiveRegion({ message }: StreamingLiveRegionProps) {
  const { text } = useHanzi();
  return (
    <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {message ? `Assistant replied: ${text(message)}` : ""}
    </div>
  );
}
