/**
 * @file components/ImeDrillView.tsx
 * @description Presentational view of the Pinyin-IME drill (Epic 40 / Story 40-7).
 *
 * Takes the `useImeDrill` result shape as props: no hooks, no services, no `apiClient`.
 * `ImeDrill` is the container; the story renders this view across the closed state set.
 *
 * Shows the Pinyin of one character and its candidates as spine `Chip`s (interactive,
 * `active` sets `aria-pressed`). This is the candidate picker stopgap named in the
 * Epic 40 design note; a proper candidate list is a spine change request, not a local
 * component. There is no handwriting on this track.
 *
 * Feedback is text in an `aria-live="polite"` region, never colour alone.
 */
import { Alert, Button, Chip, Empty, Spinner } from "@coji831/spine-react";
import { useHanzi } from "shared/hooks";
import type { ImeDrillOutcome, UseImeDrillResult } from "../hooks/useImeDrill";

export type ImeDrillViewProps = UseImeDrillResult;

const FEEDBACK: Record<ImeDrillOutcome, string> = {
  idle: "",
  correct: "Correct. That is the character for this Pinyin.",
  wrong: "Not that one. Pick another candidate and check again.",
  error: "Could not check that answer. Try again.",
};

export function ImeDrillView({
  state,
  prompt,
  options,
  selected,
  select,
  check,
  checking,
  outcome,
  retry,
}: ImeDrillViewProps) {
  const locked = outcome === "correct";
  const { text, lang } = useHanzi();

  return (
    <section
      aria-labelledby="ime-drill-title"
      className="flex-col gap-md p-md border-1 border-primary-border"
    >
      <h3 id="ime-drill-title" className="font-md m-0">
        Pinyin input drill
      </h3>

      {state === "loading" && (
        <p role="status" className="flex-align-center gap-sm font-sm m-0">
          <Spinner size="sm" />
          Loading candidates
        </p>
      )}

      {state === "error" && (
        <Alert tone="error" title="Could not load candidates">
          <Button variant="secondary" size="sm" onClick={retry}>
            Retry
          </Button>
        </Alert>
      )}

      {state === "empty" && (
        <Empty
          title="No candidates for this character yet"
          description="The drill needs at least two characters that share this Pinyin."
        />
      )}

      {state === "ready" && prompt !== null && (
        <>
          <p className="font-sm m-0">
            Pick the character for <strong>{prompt}</strong>.
          </p>
          <div className="flex-align-center flex-wrap gap-sm" role="group" aria-label="Candidates">
            {options.map((candidate) => (
              <Chip
                key={candidate}
                variant="outline"
                size="lg"
                label={<span lang={lang}>{text(candidate)}</span>}
                ariaLabel={`Candidate ${text(candidate)}`}
                active={selected === candidate}
                disabled={locked}
                onClick={() => select(candidate)}
              />
            ))}
          </div>
          <div className="flex-align-center gap-sm">
            <Button
              variant="primary"
              size="md"
              disabled={selected === null || locked}
              loading={checking}
              onClick={() => void check()}
            >
              Check
            </Button>
          </div>
          <p role="status" aria-live="polite" className="font-sm m-0">
            {FEEDBACK[outcome]}
          </p>
        </>
      )}
    </section>
  );
}
