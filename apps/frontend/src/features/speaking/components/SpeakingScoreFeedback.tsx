/**
 * @file features/speaking/components/SpeakingScoreFeedback.tsx
 * @description Server score feedback for one scored speaking take (Epic 31
 * Story 31-7; README Design note §1).
 *
 * Renders server state only: the overall `Box` variant (`pass` / `fail`) reads
 * the server's per-syllable verdicts (no client score), the heading text is the
 * server `verdict.summary`, and each syllable is a non-interactive `Chip`
 * carrying an `Icon` check/cross plus a text label — colour is never the sole
 * signal. Failing syllables are named in text for guided retry.
 */
import { Box, Chip } from "@coji831/spine-react";
import { Icon } from "shared/components";
import type { PitchVerdict } from "shared/components";
import { useHanzi } from "shared/hooks";
import {
  FAILING_GUIDANCE_LABEL,
  SCORE_FEEDBACK_LABEL,
  SYLLABLE_FEEDBACK_LABEL,
} from "../constants";

export type SpeakingScoreFeedbackProps = {
  verdict: PitchVerdict;
};

export function SpeakingScoreFeedback({ verdict }: SpeakingScoreFeedbackProps) {
  const { text } = useHanzi();
  const passed =
    verdict.syllables.length > 0 && verdict.syllables.every((item) => item.verdict === "pass");
  const failing = verdict.syllables.filter((item) => item.verdict === "fail");

  return (
    <Box
      variant={passed ? "pass" : "fail"}
      padding="md"
      className="flex-col gap-md"
      role="group"
      aria-label={SCORE_FEEDBACK_LABEL}
    >
      <div className="flex items-center gap-sm flex-wrap">
        <Icon name={passed ? "check" : "cross"} size={20} aria-hidden />
        <p className="font-md fw-600 text-primary m-0">{text(verdict.summary)}</p>
      </div>
      <div className="flex flex-wrap gap-sm" role="group" aria-label={SYLLABLE_FEEDBACK_LABEL}>
        {verdict.syllables.map((syllable) => {
          const syllablePassed = syllable.verdict === "pass";
          return (
            <Chip
              key={`${syllable.index}-${syllable.tone}`}
              variant="outline"
              interactive={false}
              icon={<Icon name={syllablePassed ? "check" : "cross"} size={16} aria-hidden />}
              label={`${text(syllable.label)} — ${syllablePassed ? "Pass" : "Needs work"}`}
            />
          );
        })}
      </div>
      {!passed && failing.length > 0 && (
        <p className="font-sm text-secondary m-0">
          {FAILING_GUIDANCE_LABEL}: {failing.map((item) => text(item.label)).join(", ")}
        </p>
      )}
    </Box>
  );
}
