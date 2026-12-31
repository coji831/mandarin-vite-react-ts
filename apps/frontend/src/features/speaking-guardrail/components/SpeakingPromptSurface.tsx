/**
 * @file components/SpeakingPromptSurface.tsx
 * @description `/speak/prompt` surface (Epic 37 Story 37-6): detail
 * archetype, PageShell -> PageHeader -> PageStack. Composes the 15-minute timer,
 * the external log form and the tutor links; no page max-width, no page grid.
 *
 * Completion also plays a short generated chime through the shared AudioManager
 * (`useCompletionChime`); a blocked or muted play is silent and non-fatal.
 *
 * Logging: a completed prompt logs a 15-minute `prompt` session; finish early,
 * leaving the route or closing the page logs the whole elapsed minutes (at
 * least 1) as an `external` session. The exit path writes through the
 * synchronous stores (guest store or the replayable queue), since a request
 * cannot be awaited during unload. Focus moves once on entry to a feature-owned
 * anchor next to the heading; no other focus is moved.
 */
import { PageHeader, PageShell, PageStack } from "shared/components";
import { useSpeakingPrompt } from "../hooks/useSpeakingPrompt";
import { ExternalLogForm } from "./ExternalLogForm";
import { PromptTimer } from "./PromptTimer";
import "./SpeakingPromptSurface.css";
import { TutorLinks } from "./TutorLinks";

export {
  LOGGED_GUEST_SUFFIX,
  LOGGED_PROMPT_MESSAGE,
  SHORT_SESSION_MESSAGE,
} from "../hooks/useSpeakingPrompt";

export interface SpeakingPromptSurfaceProps {
  isGuest: boolean;
  /** Signed-in user id; scopes the offline queue. `null` for a guest. */
  userId: string | null;
}

export const PROMPT_PAGE_TITLE = "15-minute speaking prompt";
export const PROMPT_PAGE_DESCRIPTION =
  "Talk without a script until the timer ends. Say it out loud, even if it is not perfect.";
export const PROMPT_FOCUS_TEXT = "Speaking prompt ready. Press Start when you are ready.";
export const REJECTED_MESSAGE = "Could not save these minutes. They were not kept.";
export const QUEUED_MESSAGE =
  "Could not save right now. Your minutes are kept and will be sent later.";

export function SpeakingPromptSurface({ isGuest, userId }: SpeakingPromptSurfaceProps) {
  const { prompt, outcome, failure, anchorRef, timer, finishEarly, reset } = useSpeakingPrompt({
    isGuest,
    userId,
  });

  return (
    <PageShell archetype="detail">
      <PageStack size="default">
        <PageHeader title={PROMPT_PAGE_TITLE} description={PROMPT_PAGE_DESCRIPTION} />
        <span ref={anchorRef} tabIndex={-1} className="sr-only">
          {PROMPT_FOCUS_TEXT}
        </span>
        <p className="font-lg text-primary m-0">{prompt.topic}</p>
        <PromptTimer
          phase={timer.phase}
          remainingMs={timer.remainingMs}
          statusMessage={failure ? "" : outcome || timer.announcement}
          onStart={timer.start}
          onPause={timer.pause}
          onResume={timer.resume}
          onFinishEarly={finishEarly}
          onReset={reset}
        />
        {failure ? (
          <p role="alert" className="font-md text-error m-0">
            {failure === "queued" ? QUEUED_MESSAGE : REJECTED_MESSAGE}
          </p>
        ) : null}
        <ExternalLogForm isGuest={isGuest} userId={userId} />
        <TutorLinks />
      </PageStack>
    </PageShell>
  );
}
