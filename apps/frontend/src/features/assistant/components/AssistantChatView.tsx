/**
 * AssistantChatView.tsx
 * Epic 43 / Story 43-08 — presentational chat panel. Holds no state and calls no hook or service: the
 * page passes in the view model from useAssistantConversation and useTranscriptScroll.
 *
 * Spine components are imported here at the call site, never through the shared barrel:
 * Textarea and Button (composer), Alert (quota, offline, inline error with retry), Empty (new session),
 * Spinner (loading, with text). The transcript, bubble, caret and live region are local stand-ins.
 *
 * Focus moves to the composer when the panel opens and returns to it after a reply completes. Retry is
 * a real button inside the Alert, so it is keyboard reachable.
 */
import { useEffect, useRef, type FormEvent, type RefObject } from "react";
import { Alert, Button, Empty, Spinner, Textarea } from "@coji831/spine-react";
import type { AssistantPhase, AssistantTurn } from "../hooks/useAssistantConversation";
import { ChatTranscript } from "./ChatTranscript";
import { StreamingLiveRegion } from "./StreamingLiveRegion";
import { TurnBubble } from "./TurnBubble";
import "./AssistantChat.css";

export interface AssistantChatViewProps {
  turns: AssistantTurn[];
  phase: AssistantPhase;
  pending: boolean;
  errorMessage: string | null;
  announcement: string | null;
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  onRetry: () => void;
  scrollRef: RefObject<HTMLDivElement | null>;
  onScroll: () => void;
  showJumpToLatest: boolean;
  onJumpToLatest: () => void;
}

export function AssistantChatView({
  turns,
  phase,
  pending,
  errorMessage,
  announcement,
  draft,
  onDraftChange,
  onSend,
  onRetry,
  scrollRef,
  onScroll,
  showJumpToLatest,
  onJumpToLatest,
}: AssistantChatViewProps) {
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const composerLocked = pending || phase === "quota";
  const sendDisabled = composerLocked || draft.trim() === "";

  useEffect(() => {
    if (!pending && (phase === "empty" || phase === "ready")) {
      composerRef.current?.focus();
    }
  }, [pending, phase]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sendDisabled) onSend();
  };

  return (
    <section aria-label="Assistant conversation" className="flex-col gap-md">
      {phase === "offline" && (
        <Alert
          tone="warn"
          title="You are offline"
          action={{ label: "Reconnect", onClick: onRetry }}
        >
          The reply stopped. Reconnect to finish it. Your turn is not counted again.
        </Alert>
      )}
      {phase === "quota" && (
        <Alert tone="info" title="Guest turn limit reached">
          You have used today&apos;s guest turns. Sign in to keep chatting.
        </Alert>
      )}
      {phase === "error" && (
        <Alert
          tone="error"
          title="The reply did not finish"
          action={{ label: "Retry", onClick: onRetry }}
        >
          {errorMessage ?? "Something went wrong. Try again."}
        </Alert>
      )}

      <ChatTranscript label="Conversation" busy={pending} scrollRef={scrollRef} onScroll={onScroll}>
        {turns.length === 0 ? (
          <Empty
            title="Ask a question to begin"
            description="Your conversation appears here as it streams in."
          />
        ) : (
          turns.map((turn) => (
            <TurnBubble
              key={turn.id}
              role={turn.role}
              text={turn.text}
              complete={turn.complete}
              failed={turn.failed}
            />
          ))
        )}
        {phase === "loading" && (
          <div className="flex-align-center gap-sm">
            <Spinner size="sm" hidden />
            <span className="font-sm">Thinking...</span>
          </div>
        )}
      </ChatTranscript>

      {showJumpToLatest && (
        <Button variant="ghost" size="sm" className="assistant-chat__jump" onClick={onJumpToLatest}>
          Jump to latest
        </Button>
      )}

      <StreamingLiveRegion message={announcement} />

      <form className="assistant-chat__composer flex gap-sm" onSubmit={handleSubmit}>
        <div className="flex-1 min-w-0">
          <Textarea
            ref={composerRef}
            aria-label="Message the assistant"
            rows={3}
            value={draft}
            onChange={onDraftChange}
            disabled={composerLocked}
          />
        </div>
        <Button type="submit" variant="primary" loading={pending} disabled={sendDisabled}>
          Send
        </Button>
      </form>
    </section>
  );
}
