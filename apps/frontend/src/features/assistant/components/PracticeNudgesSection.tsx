/**
 * @file features/assistant/components/PracticeNudgesSection.tsx
 * @description The Settings "Practice nudges" row (Epic 46 / Story 46-2, archetype `settings`). A spine `Switch`,
 * default off. Loading disables the Switch (aria-busy, "Saving..."); a failed save reverts it with an error Alert;
 * offline disables it with a warn Alert. A guest sees a register prompt and no control. Quiet hours are text only.
 */
import { Alert, Box, Switch } from "@coji831/spine-react";
import { Button, GuestUpsell } from "shared/components";
import { useNudgePreference } from "../hooks/useNudgePreference";

export interface PracticeNudgesSectionProps {
  isGuest: boolean;
}

export const NUDGES_TITLE = "Practice nudges";
export const NUDGES_SWITCH_LABEL = "Practice nudges";
export const NUDGES_DESCRIPTION =
  "A gentle reminder when you have reviews waiting. Quiet hours 21:00 to 08:00, your time.";
export const NUDGES_SAVING = "Saving...";
export const NUDGES_STATE_ON = "On";
export const NUDGES_STATE_OFF = "Off";
export const NUDGES_SAVE_ERROR_TITLE = "Could not save your choice";
export const NUDGES_SAVE_ERROR_BODY = "Practice nudges were put back to how they were. Try again.";
export const NUDGES_LOAD_ERROR_TITLE = "Could not load your choice";
export const NUDGES_LOAD_ERROR_BODY = "Your saved setting is unknown, so it cannot be changed yet.";
export const NUDGES_RETRY = "Retry";
export const NUDGES_OFFLINE_TITLE = "You are offline";
export const NUDGES_OFFLINE_BODY = "Reconnect to change practice nudges. Nothing was sent.";
export const NUDGES_GUEST_TITLE = "Get practice nudges";
export const NUDGES_GUEST_DESCRIPTION =
  "Create an account to opt in to a reminder when your reviews are due.";
export const NUDGES_GUEST_CTA = "Create an account";

export function PracticeNudgesSection({ isGuest }: PracticeNudgesSectionProps) {
  const { optedIn, isLoading, isSaving, isOffline, loadFailed, saveFailed, toggle, retryLoad } =
    useNudgePreference(isGuest);

  if (isGuest) {
    return (
      <Box variant="card" className="flex flex-col gap-sm">
        <h2 className="font-lg fw-600 text-primary m-0">{NUDGES_TITLE}</h2>
        <GuestUpsell
          title={NUDGES_GUEST_TITLE}
          description={NUDGES_GUEST_DESCRIPTION}
          icon="lock"
          ctaLabel={NUDGES_GUEST_CTA}
        />
      </Box>
    );
  }

  const busy = isLoading || isSaving;
  const disabled = busy || isOffline || loadFailed;

  return (
    <Box variant="card" className="flex flex-col gap-sm">
      <h2 className="font-lg fw-600 text-primary m-0">{NUDGES_TITLE}</h2>
      <p id="practice-nudges-description" className="font-sm text-secondary m-0">
        {NUDGES_DESCRIPTION}
      </p>
      <div className="flex items-center gap-sm" aria-busy={busy}>
        <Switch
          id="practice-nudges-switch"
          label={NUDGES_SWITCH_LABEL}
          aria-describedby="practice-nudges-description"
          checked={optedIn}
          disabled={disabled}
          onChange={toggle}
        />
        <span className="font-sm fw-500 text-secondary" role="status">
          {isSaving ? NUDGES_SAVING : optedIn ? NUDGES_STATE_ON : NUDGES_STATE_OFF}
        </span>
      </div>
      {isOffline ? (
        <Alert tone="warn" title={NUDGES_OFFLINE_TITLE}>
          {NUDGES_OFFLINE_BODY}
        </Alert>
      ) : null}
      {saveFailed ? (
        <Alert tone="error" title={NUDGES_SAVE_ERROR_TITLE}>
          {NUDGES_SAVE_ERROR_BODY}
        </Alert>
      ) : null}
      {loadFailed ? (
        <Box className="flex flex-col gap-sm">
          <Alert tone="error" title={NUDGES_LOAD_ERROR_TITLE}>
            {NUDGES_LOAD_ERROR_BODY}
          </Alert>
          <Box>
            <Button variant="secondary" size="sm" onClick={retryLoad} disabled={isOffline}>
              {NUDGES_RETRY}
            </Button>
          </Box>
        </Box>
      ) : null}
    </Box>
  );
}
