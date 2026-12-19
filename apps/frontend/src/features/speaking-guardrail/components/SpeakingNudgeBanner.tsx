/**
 * @file components/SpeakingNudgeBanner.tsx
 * @description Speaking nudges for the dashboard (Epic 37 Story 37-5).
 * Props-based and presentational; never gates a route and has no dismiss.
 *
 *   - `zero-output`: the two-week banner. A warning `Alert` (no dismiss) with
 *     the primary CTA "Start 15-Min Guided Prompt Now" and the tutor links as
 *     plain external anchors, secondary.
 *   - `below-pace`: an informational `Alert`, announced politely (`role="status"`).
 *     The container decides when it shows (once per ISO week).
 */
import { Alert, TextLink } from "@coji831/spine-react";
import type { SpeakingTutorLink } from "@mandarin/shared-types";
import { Button } from "shared/components";

export interface SpeakingNudgeBannerProps {
  kind: "zero-output" | "below-pace";
  /** Opens the guided prompt. */
  onStartPrompt: () => void;
  tutorLinks?: SpeakingTutorLink[];
  weekMinutes?: number;
  paceMinutes?: number;
}

export const BANNER_TITLE = "No speaking practice for two weeks";
export const BANNER_BODY =
  "Reading and reviewing will not make you speak. Fifteen minutes of talking closes the gap.";
export const BANNER_CTA = "Start 15-Min Guided Prompt Now";
export const NUDGE_TITLE = "You are behind this week's speaking pace";

export function SpeakingNudgeBanner({
  kind,
  onStartPrompt,
  tutorLinks = [],
  weekMinutes = 0,
  paceMinutes = 0,
}: SpeakingNudgeBannerProps) {
  if (kind === "below-pace") {
    return (
      <Alert tone="info" title={NUDGE_TITLE}>
        {`${weekMinutes} min so far; about ${paceMinutes} min keeps you on pace for the weekly target.`}
      </Alert>
    );
  }

  return (
    <section aria-label="Speaking guardrail" className="flex flex-col gap-sm">
      <Alert tone="warn" title={BANNER_TITLE}>
        {BANNER_BODY}
      </Alert>
      <div className="flex-center gap-sm">
        <Button variant="primary" size="lg" onClick={onStartPrompt}>
          {BANNER_CTA}
        </Button>
        {tutorLinks.map((link) => (
          <TextLink key={link.id} asChild>
            <a href={link.url} target="_blank" rel="noopener noreferrer">
              {`${link.label} (external)`}
            </a>
          </TextLink>
        ))}
      </div>
    </section>
  );
}
