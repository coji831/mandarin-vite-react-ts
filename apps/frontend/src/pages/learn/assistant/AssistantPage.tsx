/**
 * @file pages/learn/assistant/AssistantPage.tsx
 * @description Route container for `/learn/assistant` (Epic 43 Story 43-08; `detail` archetype, Focus).
 * Composes the page-anatomy chain PageShell -> PageHeader -> PageStack and delegates the chat to the
 * assistant feature. Guests may chat (the server caps guest turns); the guest turn counter is a spine
 * Chip in the header, and it counts turns sent in this session.
 */
import { useState } from "react";
import { Chip } from "@coji831/spine-react";
import { useAuth } from "features/auth";
import {
  AssistantChatView,
  GUEST_TURN_LIMIT,
  useAssistantConversation,
  useTranscriptScroll,
} from "features/assistant";
import { PageHeader, PageShell, PageStack } from "shared/components";

export function AssistantPage() {
  const { isAuthenticated } = useAuth();
  const [sessionId] = useState(() => crypto.randomUUID());
  const conversation = useAssistantConversation({ sessionId });
  const scroll = useTranscriptScroll(conversation.turns);

  return (
    <PageShell archetype="detail">
      <PageStack>
        <PageHeader
          title="Assistant"
          description="Ask about your Mandarin study. Replies stream in as they are written."
        >
          {!isAuthenticated && (
            <Chip
              variant="surface"
              size="sm"
              label={`Guest turns: ${conversation.turnsUsed} of ${GUEST_TURN_LIMIT}`}
            />
          )}
        </PageHeader>
        <AssistantChatView
          turns={conversation.turns}
          phase={conversation.phase}
          pending={conversation.pending}
          errorMessage={conversation.errorMessage}
          announcement={conversation.announcement}
          draft={conversation.draft}
          onDraftChange={conversation.setDraft}
          onSend={conversation.send}
          onRetry={conversation.retry}
          scrollRef={scroll.scrollRef}
          onScroll={scroll.onScroll}
          showJumpToLatest={scroll.showJumpToLatest}
          onJumpToLatest={scroll.jumpToLatest}
        />
      </PageStack>
    </PageShell>
  );
}
