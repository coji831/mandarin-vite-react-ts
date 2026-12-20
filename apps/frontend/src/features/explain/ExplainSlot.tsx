/**
 * ExplainSlot.tsx
 * Epic 42 / Story 42-7 — the Explain slot container. Wires `useExplain` (state and API) and the
 * auth guest state into the presentational `ExplainSlotView`. Placed in the lesson and reading
 * `detail` body only (D5); never in review or quiz Focus surfaces.
 */
import { useId } from "react";
import { useAuth } from "../auth/context/AuthContext";
import { ExplainSlotView } from "./components/ExplainSlotView";
import { useExplain, type ExplainSubject } from "./hooks/useExplain";

export interface ExplainSlotProps {
  /** The item being explained: its content id, kind and HSK level (D6). */
  subject: ExplainSubject;
}

export function ExplainSlot({ subject }: ExplainSlotProps) {
  const { isAuthenticated } = useAuth();
  const panelId = useId();
  const explain = useExplain(subject, { isGuest: !isAuthenticated });

  return (
    <ExplainSlotView
      panelId={panelId}
      expanded={explain.expanded}
      phase={explain.phase}
      body={explain.body}
      truncated={explain.truncated}
      candidates={explain.candidates}
      canReport={explain.canReport}
      isGuest={!isAuthenticated}
      feedbackPhase={explain.feedbackPhase}
      feedbackNote={explain.feedbackNote}
      onToggle={explain.toggle}
      onRetry={explain.retry}
      onChooseCandidate={explain.chooseCandidate}
      onOpenFeedback={explain.openFeedback}
      onCloseFeedback={explain.closeFeedback}
      onFeedbackNoteChange={explain.setFeedbackNote}
      onSubmitFeedback={() => {
        void explain.submitFeedback();
      }}
    />
  );
}
