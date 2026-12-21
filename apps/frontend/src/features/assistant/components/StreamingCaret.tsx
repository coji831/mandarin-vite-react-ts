/**
 * StreamingCaret.tsx
 * Epic 43 / Story 43-08 — the caret shown after the text of a streaming assistant turn. Decorative
 * (aria-hidden). Under `prefers-reduced-motion` it is static: no blink. The media query is read by the
 * shared hook; the CSS repeats the rule so a caret never blinks even before the hook reports.
 *
 * Local stand-in for a spine export (spine gap, D7). Swap for spine's streaming caret once it ships.
 */
import { useMediaQuery } from "shared/hooks";
import "./AssistantChat.css";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export interface StreamingCaretProps {
  /** Forces the static caret. Defaults to the user's reduced-motion preference. */
  staticMode?: boolean;
}

export function StreamingCaret({ staticMode }: StreamingCaretProps) {
  const prefersReduced = useMediaQuery(REDUCED_MOTION_QUERY);
  const isStatic = staticMode ?? prefersReduced;
  return (
    <span
      className={
        isStatic
          ? "streaming-caret inline-block streaming-caret--static"
          : "streaming-caret inline-block"
      }
      aria-hidden="true"
      data-testid="streaming-caret"
    />
  );
}
