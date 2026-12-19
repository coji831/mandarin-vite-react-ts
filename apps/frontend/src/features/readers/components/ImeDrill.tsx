/**
 * @file components/ImeDrill.tsx
 * @description Pinyin-IME drill for the Fast Casual track (Epic 40 / Story 40-7).
 *
 * Shows the Pinyin of one character and its candidates as spine `Chip`s
 * (interactive, `active` sets `aria-pressed`). This is the candidate picker stopgap
 * named in the Epic 40 design note; a proper candidate list is a spine change
 * request, not a local component. There is no handwriting on this track.
 *
 * Feedback is text in an `aria-live="polite"` region, never colour alone. The
 * server decides correctness (see `useImeDrill`).
 */
import { Alert, Button, Chip, Empty, Spinner } from "@coji831/spine-react";
import { useImeDrill } from "../hooks/useImeDrill";
import type { ImeDrillOutcome } from "../hooks/useImeDrill";

export type ImeDrillProps = {
  /** The character to drill. Remount with `key={glyph}` when it changes. */
  glyph: string;
};

const FEEDBACK: Record<ImeDrillOutcome, string> = {
  idle: "",
  correct: "Correct. That is the character for this Pinyin.",
  wrong: "Not that one. Pick another candidate and check again.",
  error: "Could not check that answer. Try again.",
};

export function ImeDrill({ glyph }: ImeDrillProps) {
  const drill = useImeDrill(glyph);
  const locked = drill.outcome === "correct";

  return (
    <section
      aria-labelledby="ime-drill-title"
      className="flex-col gap-md p-md border-1 border-primary-border"
    >
      <h3 id="ime-drill-title" className="font-md m-0">
        Pinyin input drill
      </h3>

      {drill.state === "loading" && (
        <p role="status" className="flex-align-center gap-sm font-sm m-0">
          <Spinner size="sm" />
          Loading candidates
        </p>
      )}

      {drill.state === "error" && (
        <Alert tone="error" title="Could not load candidates">
          <Button variant="secondary" size="sm" onClick={drill.retry}>
            Retry
          </Button>
        </Alert>
      )}

      {drill.state === "empty" && (
        <Empty
          title="No candidates for this character yet"
          description="The drill needs at least two characters that share this Pinyin."
        />
      )}

      {drill.state === "ready" && drill.prompt !== null && (
        <>
          <p className="font-sm m-0">
            Pick the character for <strong>{drill.prompt}</strong>.
          </p>
          <div className="flex-align-center flex-wrap gap-sm" role="group" aria-label="Candidates">
            {drill.options.map((candidate) => (
              <Chip
                key={candidate}
                variant="outline"
                size="lg"
                label={candidate}
                ariaLabel={`Candidate ${candidate}`}
                active={drill.selected === candidate}
                disabled={locked}
                onClick={() => drill.select(candidate)}
              />
            ))}
          </div>
          <div className="flex-align-center gap-sm">
            <Button
              variant="primary"
              size="md"
              disabled={drill.selected === null || locked}
              loading={drill.checking}
              onClick={() => void drill.check()}
            >
              Check
            </Button>
          </div>
          <p role="status" aria-live="polite" className="font-sm m-0">
            {FEEDBACK[drill.outcome]}
          </p>
        </>
      )}
    </section>
  );
}
