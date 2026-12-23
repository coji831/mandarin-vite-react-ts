/**
 * ExplainSlotView.tsx
 * Epic 42 / Story 42-7 — presentational Explain disclosure. Holds no state and calls no hook or
 * service: the container (`ExplainSlot`) passes the `useExplain` view model in.
 *
 * Disclosure is a spine Button with aria-expanded and aria-controls (no new spine component).
 * Spine components are imported at this call site, never through the shared barrel.
 * Report-a-mistake: guests get a disabled affordance with a sign-in prompt (D4).
 */
import type { ExplainCandidate } from "@mandarin/shared-types";
import {
  Alert,
  Badge,
  Button,
  Card,
  Empty,
  Skeleton,
  Spinner,
  Textarea,
} from "@coji831/spine-react";
import { GuestUpsell } from "shared/components";
import type { ExplainPhase, FeedbackPhase } from "../hooks/useExplain";
import "./ExplainSlotView.css";
import { useHanzi } from "shared/hooks";

export interface ExplainSlotViewProps {
  /** Id of the panel the disclosure controls (aria-controls). */
  panelId: string;
  expanded: boolean;
  phase: ExplainPhase;
  body: string | undefined;
  truncated: boolean;
  candidates: ExplainCandidate[];
  canReport: boolean;
  isGuest: boolean;
  feedbackPhase: FeedbackPhase;
  feedbackNote: string;
  onToggle: () => void;
  onRetry: () => void;
  onChooseCandidate: (candidate: ExplainCandidate) => void;
  onOpenFeedback: () => void;
  onCloseFeedback: () => void;
  onFeedbackNoteChange: (note: string) => void;
  onSubmitFeedback: () => void;
}

const FEEDBACK_NOTE_ID = "explain-feedback-note";
const GUEST_REPORT_HINT_ID = "explain-report-guest-hint";

export function ExplainSlotView(props: ExplainSlotViewProps) {
  const {
    panelId,
    expanded,
    phase,
    body,
    truncated,
    candidates,
    canReport,
    isGuest,
    feedbackPhase,
    feedbackNote,
    onToggle,
    onRetry,
    onChooseCandidate,
    onOpenFeedback,
    onCloseFeedback,
    onFeedbackNoteChange,
    onSubmitFeedback,
  } = props;

  const { text } = useHanzi();
  const showReportAffordance = phase === "populated" && (canReport || isGuest);

  return (
    <section className="flex-col gap-sm" aria-label="Explain">
      <Button
        variant="ghost"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={onToggle}
        className="explain-slot__toggle self-start"
      >
        {expanded ? "Hide explanation" : "Explain this"}
      </Button>

      {expanded && (
        <div
          id={panelId}
          className="explain-slot__region flex-col gap-sm p-md radius-md min-h-0 overflow-y-auto"
          tabIndex={phase === "populated" ? 0 : undefined}
          aria-label={phase === "populated" ? "Explanation" : undefined}
        >
          {phase === "loading" && (
            <div className="flex-align-center gap-sm" aria-busy="true">
              <Spinner size="sm" />
              <span className="font-sm">Loading explanation</span>
              <Skeleton variant="line" />
            </div>
          )}

          {phase === "populated" && (
            <div className="flex-col gap-sm">
              <p className="m-0 font-md">{body && text(body)}</p>
              {truncated && <Badge variant="surface">Shortened</Badge>}
            </div>
          )}

          {phase === "empty" && (
            <Empty title="No explanation for this item yet" description="Try again later." />
          )}

          {phase === "candidates" && (
            <div className="flex-col gap-sm">
              <p className="m-0 font-sm">Did you mean one of these?</p>
              <ul className="explain-slot__candidates flex-col gap-xs m-0 p-0">
                {candidates.map((candidate) => (
                  <li key={`${candidate.kind}:${candidate.contentId}`}>
                    <Card
                      title={text(candidate.contentId)}
                      subtitle={candidate.kind}
                      badge={<Badge variant="accent">{candidate.matchedBy}</Badge>}
                      onClick={() => onChooseCandidate(candidate)}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {phase === "error" && (
            <Alert
              tone="error"
              title="Explanation unavailable"
              action={{ label: "Try again", onClick: onRetry }}
            >
              Something went wrong while preparing this explanation.
            </Alert>
          )}

          {phase === "offline" && (
            <Alert
              tone="warn"
              title="You are offline"
              action={{ label: "Try again", onClick: onRetry }}
            >
              Reconnect to load this explanation.
            </Alert>
          )}

          {phase === "quota-exhausted" &&
            (isGuest ? (
              <GuestUpsell
                title="Explain limit reached"
                description="Create an account to keep asking for explanations."
              />
            ) : (
              <Alert tone="warn" title="Explain limit reached">
                You have used today&apos;s explanations. Try again tomorrow.
              </Alert>
            ))}

          {showReportAffordance && (
            <div className="explain-slot__report flex-col gap-xs">
              {isGuest ? (
                <>
                  <Button variant="ghost" disabled aria-describedby={GUEST_REPORT_HINT_ID}>
                    Report a mistake
                  </Button>
                  <p id={GUEST_REPORT_HINT_ID} className="m-0 font-sm">
                    Sign in to report a mistake.
                  </p>
                </>
              ) : (
                feedbackPhase === "closed" && (
                  <Button variant="ghost" onClick={onOpenFeedback}>
                    Report a mistake
                  </Button>
                )
              )}

              {!isGuest && feedbackPhase !== "closed" && feedbackPhase !== "sent" && (
                <form
                  className="flex-col gap-xs w-full"
                  aria-label="Report a mistake"
                  onSubmit={(event) => {
                    event.preventDefault();
                    onSubmitFeedback();
                  }}
                >
                  <label htmlFor={FEEDBACK_NOTE_ID} className="m-0 font-sm">
                    What is wrong with this explanation? (optional)
                  </label>
                  <Textarea
                    id={FEEDBACK_NOTE_ID}
                    rows={3}
                    value={feedbackNote}
                    disabled={feedbackPhase === "submitting"}
                    onChange={(value: string) => onFeedbackNoteChange(value)}
                  />
                  <div className="flex-align-center gap-sm">
                    <Button
                      variant="primary"
                      type="submit"
                      disabled={feedbackPhase === "submitting"}
                    >
                      Send report
                    </Button>
                    <Button
                      variant="ghost"
                      type="button"
                      onClick={onCloseFeedback}
                      disabled={feedbackPhase === "submitting"}
                    >
                      Cancel
                    </Button>
                  </div>
                  {feedbackPhase === "failed" && (
                    <Alert tone="error" title="Report not sent">
                      The report did not reach the server. Send it again.
                    </Alert>
                  )}
                </form>
              )}

              {feedbackPhase === "sent" && (
                <p role="status" className="m-0 font-sm">
                  Thanks, the report was sent.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
