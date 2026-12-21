/**
 * ChatTranscript.tsx
 * Epic 43 / Story 43-08 — the scrollable log of turns. `role="log"` with `aria-live="off"`: the log does
 * not announce its own additions (that would announce every token). The completed reply is announced
 * by StreamingLiveRegion. `aria-busy` is set while a turn streams. The region is focusable so keyboard
 * users can scroll it. Presentational: scroll state comes from useTranscriptScroll via the caller.
 *
 * Local stand-in for a spine export (spine gap, D7). Swap for spine's transcript once it ships.
 */
import type { ReactNode, RefObject } from "react";
import "./AssistantChat.css";

export interface ChatTranscriptProps {
  label: string;
  busy: boolean;
  children?: ReactNode;
  scrollRef: RefObject<HTMLDivElement | null>;
  onScroll: () => void;
}

export function ChatTranscript({
  label,
  busy,
  children,
  scrollRef,
  onScroll,
}: ChatTranscriptProps) {
  return (
    <div
      ref={scrollRef}
      role="log"
      aria-live="off"
      aria-label={label}
      aria-busy={busy}
      tabIndex={0}
      onScroll={onScroll}
      className="chat-transcript flex-col gap-md min-h-0 overflow-y-auto p-md radius-md bg-surface-dark-alt"
    >
      {children}
    </div>
  );
}
