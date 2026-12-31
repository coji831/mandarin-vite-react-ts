/**
 * index.ts
 * Epic 43 / Story 43-08 — barrel for the assistant feature. Re-exports the presentational panel, the
 * conversation and scroll hooks, and the turn types. Services and local stand-ins are used inside it.
 */
export { AssistantChatView } from "./components/AssistantChatView";
export type { AssistantChatViewProps } from "./components/AssistantChatView";
export {
  useAssistantConversation,
  GUEST_TURN_LIMIT,
  QUOTA_EXHAUSTED_CODE,
} from "./hooks/useAssistantConversation";
export type {
  AssistantPhase,
  AssistantTurn,
  UseAssistantConversationResult,
} from "./hooks/useAssistantConversation";
export { useTranscriptScroll } from "./hooks/useTranscriptScroll";
export { PracticeNudgesSection } from "./components/PracticeNudgesSection";
export type { PracticeNudgesSectionProps } from "./components/PracticeNudgesSection";
export { useNudgePreference } from "./hooks/useNudgePreference";
export type { UseNudgePreferenceResult } from "./hooks/useNudgePreference";
export { useAssistantSessionId } from "./hooks/useAssistantSessionId";
