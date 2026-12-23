/**
 * TurnBubble.tsx
 * Epic 43 / Story 43-08 — one turn in the transcript. User turns and assistant turns share the shape;
 * an assistant turn that is still streaming shows the caret, and a failed turn says so in text (not
 * colour alone). Presentational: holds no state.
 *
 * Local stand-in for a spine export (spine gap, D7). Swap for spine's turn bubble once it ships.
 */
import { StreamingCaret } from "./StreamingCaret";
import "./AssistantChat.css";
import { useHanzi } from "shared/hooks";

export interface TurnBubbleProps {
  role: "user" | "assistant";
  text: string;
  complete: boolean;
  failed: boolean;
}

export function TurnBubble({ role, text, complete, failed }: TurnBubbleProps) {
  const speaker = role === "user" ? "You" : "Assistant";
  const { text: toScript } = useHanzi();
  const streaming = role === "assistant" && !complete && !failed;
  return (
    <article
      className={`turn-bubble flex-col gap-xs p-md radius-md ${role === "user" ? "turn-bubble--user bg-primary-bg-light" : "bg-surface-dark"}`}
      aria-label={`${speaker} said`}
    >
      <span className="font-xs fw-600 text-secondary">{speaker}</span>
      <p className="turn-bubble__text font-md text-primary m-0">
        {role === "assistant" ? toScript(text) : text}
        {streaming && <StreamingCaret />}
      </p>
      {failed && <span className="font-xs fw-600 text-error">This reply did not finish.</span>}
    </article>
  );
}
