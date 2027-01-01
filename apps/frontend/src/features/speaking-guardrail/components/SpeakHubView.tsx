/**
 * @file components/SpeakHubView.tsx
 * @description The speaking hub's bodies (Epic 56 Story 56-4, frames `speak`, `speak-guest`, `speak-saved`): the week
 *   card, the prompt card and the tutor card, plus loading, offline and load-error states. A guest has no "Log time"
 *   and no tutor card. Props only.
 */
import type { Ref } from "react";
import { Link } from "react-router-dom";
import { Alert, Box, Button as SpineButton, Skeleton } from "@coji831/spine-react";
import type { SpeakingPhrasePrompt } from "@mandarin/shared-constants";
import { Button } from "shared/components";
import { speak_prompt } from "shared/constants";
import {
  LOAD_ERROR,
  LOG_TIME_LABEL,
  NOTHING_LOGGED,
  OFFLINE_NOTICE,
  OPEN_TUTORS_LABEL,
  RETRY_LABEL,
  START_PROMPT_LABEL,
  TUTOR_TITLE,
  promptLine,
  savedLine,
  weekLine,
} from "../constants";
import type { SpeakRouteState } from "../types";
import type { SpeakHubViewName } from "../utils/speakHubView";

export interface SpeakHubViewProps {
  view: SpeakHubViewName;
  isGuest: boolean;
  /** Minutes of this week; null for a guest with nothing logged. */
  weekMinutes: number | null;
  targetMinutes: number;
  prompt: Pick<SpeakingPhrasePrompt, "title" | "minutes">;
  /** Minutes just saved; the line takes the tutor card's place. */
  savedMinutes: number | null;
  onLogTime: () => void;
  onOpenTutors: () => void;
  onRetry: () => void;
  /** The "Start prompt" link, so focus can be put on it. */
  startRef?: Ref<HTMLAnchorElement>;
  /** Set while the card shows a finished prompt: "Start prompt" opens that one, not the next. */
  redoPromptId?: string;
}

const CARD = "flex-col gap-sm w-full";

export function SpeakHubView({
  view,
  isGuest,
  weekMinutes,
  targetMinutes,
  prompt,
  savedMinutes,
  onLogTime,
  onOpenTutors,
  onRetry,
  startRef,
  redoPromptId,
}: SpeakHubViewProps) {
  if (view === "loading") return <Skeleton variant="card" />;

  const ready = view === "ready";
  const startState: SpeakRouteState | undefined = redoPromptId ? { redoPromptId } : undefined;
  return (
    <>
      {view === "offline" ? <Alert tone="info" title={OFFLINE_NOTICE} /> : null}
      {view === "error" ? (
        <Alert tone="error" title={LOAD_ERROR}>
          <Button variant="secondary" onClick={onRetry}>
            {RETRY_LABEL}
          </Button>
        </Alert>
      ) : null}

      {ready ? (
        <Box variant="card" padding="md" className={CARD}>
          <p className="font-md text-primary m-0">
            {weekMinutes === null ? NOTHING_LOGGED : weekLine(weekMinutes, targetMinutes)}
          </p>
          {isGuest ? null : (
            <Button variant="secondary" onClick={onLogTime}>
              {LOG_TIME_LABEL}
            </Button>
          )}
        </Box>
      ) : null}

      <Box variant="card" padding="md" className={CARD}>
        <p className="font-md text-primary m-0">{promptLine(prompt.title, prompt.minutes)}</p>
        <SpineButton asChild variant="primary">
          <Link ref={startRef} to={speak_prompt} state={startState}>
            {START_PROMPT_LABEL}
          </Link>
        </SpineButton>
      </Box>

      {ready && !isGuest && savedMinutes === null ? (
        <Box variant="card" padding="md" className={CARD}>
          <p className="font-md text-primary m-0">{TUTOR_TITLE}</p>
          <Button variant="secondary" onClick={onOpenTutors}>
            {OPEN_TUTORS_LABEL}
          </Button>
        </Box>
      ) : null}

      {/* The live region is there before its words, so the saved line is announced. */}
      <div role="status">
        {savedMinutes !== null ? (
          <p className="font-md text-success m-0">{savedLine(savedMinutes)}</p>
        ) : null}
      </div>
    </>
  );
}
