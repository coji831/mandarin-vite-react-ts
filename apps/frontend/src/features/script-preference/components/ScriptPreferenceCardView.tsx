/**
 * @file features/script-preference/components/ScriptPreferenceCardView.tsx
 * @description Presentational "Characters" card of `/settings` (Story 49-3, archetype `settings`).
 * Every state of the epic's design note is a prop. The CC-CEDICT attribution is always shown.
 */
import { Alert, Box, Switch, TextLink } from "@coji831/spine-react";
import { Link } from "react-router-dom";
import { register_page } from "shared/constants";
import type { UseScriptPreferenceResult } from "../hooks/useScriptPreference";

export interface ScriptPreferenceCardViewProps extends UseScriptPreferenceResult {
  isGuest: boolean;
}

export const SCRIPT_TITLE = "Characters";
export const SCRIPT_DESCRIPTION =
  "Show Chinese text in traditional characters. Pinyin and English are unchanged. Some characters with more than one traditional form stay simplified.";
export const SCRIPT_SWITCH_LABEL = "Traditional characters";
export const SCRIPT_STATE_ON = "On";
export const SCRIPT_STATE_OFF = "Off";
export const SCRIPT_LOADING = "Loading...";
export const SCRIPT_SAVING = "Saving...";
export const SCRIPT_RETRY = "Retry";
export const SCRIPT_LOAD_ERROR_TITLE = "Could not load your choice";
export const SCRIPT_LOAD_ERROR_BODY = "Your saved setting is unknown, so it cannot be changed yet.";
export const SCRIPT_SAVE_ERROR_TITLE = "Could not save your choice";
export const SCRIPT_SAVE_ERROR_BODY = "The script was put back to how it was. Try again.";
export const SCRIPT_OFFLINE_TITLE = "You are offline";
export const SCRIPT_OFFLINE_BODY = "Reconnect to change the script. Nothing was sent.";
export const SCRIPT_MAP_ERROR_TITLE = "Could not load traditional characters";
export const SCRIPT_MAP_ERROR_BODY = "Text is shown in simplified characters for now.";

const CEDICT_URL = "https://www.mdbg.net/chinese/dictionary?page=cc-cedict";
const LICENSE_URL = "https://creativecommons.org/licenses/by-sa/4.0/";
const DESCRIPTION_ID = "script-preference-description";
const STATUS_ID = "script-preference-status";

export function ScriptPreferenceCardView({
  isGuest,
  isTraditional,
  isLoading,
  isSaving,
  isMapLoading,
  isOffline,
  loadFailed,
  saveFailed,
  mapFailed,
  toggle,
  retryLoad,
  retryMap,
}: ScriptPreferenceCardViewProps) {
  const status = isSaving
    ? SCRIPT_SAVING
    : isLoading || isMapLoading
      ? SCRIPT_LOADING
      : isTraditional
        ? SCRIPT_STATE_ON
        : SCRIPT_STATE_OFF;

  return (
    <Box variant="card" className="flex flex-col gap-sm">
      <h2 className="font-lg fw-600 text-primary m-0">{SCRIPT_TITLE}</h2>
      <p id={DESCRIPTION_ID} className="font-sm text-secondary m-0">
        {SCRIPT_DESCRIPTION}
      </p>
      <div className="flex items-center gap-sm" aria-busy={isLoading || isSaving || isMapLoading}>
        <Switch
          id="script-preference-switch"
          label={SCRIPT_SWITCH_LABEL}
          aria-describedby={`${DESCRIPTION_ID} ${STATUS_ID}`}
          checked={isTraditional}
          disabled={isLoading || isSaving || loadFailed || isOffline}
          onChange={toggle}
        />
        <span id={STATUS_ID} className="font-sm fw-500 text-secondary" role="status">
          {status}
        </span>
      </div>
      <p className="flex items-center gap-sm font-2xl text-primary m-0">
        <span className="sr-only">Simplified:</span>
        <span lang="zh-Hans">爱学语言</span>
        <span aria-hidden="true">→</span>
        <span className="sr-only">Traditional:</span>
        <span lang="zh-Hant">愛學語言</span>
      </p>
      {isOffline ? (
        <Alert tone="warn" title={SCRIPT_OFFLINE_TITLE}>
          {SCRIPT_OFFLINE_BODY}
        </Alert>
      ) : null}
      {loadFailed ? (
        <Alert
          tone="error"
          title={SCRIPT_LOAD_ERROR_TITLE}
          action={{ label: SCRIPT_RETRY, onClick: retryLoad }}
        >
          {SCRIPT_LOAD_ERROR_BODY}
        </Alert>
      ) : null}
      {saveFailed ? (
        <Alert tone="error" title={SCRIPT_SAVE_ERROR_TITLE}>
          {SCRIPT_SAVE_ERROR_BODY}
        </Alert>
      ) : null}
      {mapFailed ? (
        <Alert
          tone="warn"
          title={SCRIPT_MAP_ERROR_TITLE}
          action={retryMap ? { label: SCRIPT_RETRY, onClick: retryMap } : undefined}
        >
          {SCRIPT_MAP_ERROR_BODY}
        </Alert>
      ) : null}
      {isGuest ? (
        <p className="font-sm text-secondary m-0">
          Saved for this session only.{" "}
          <TextLink asChild className="text-underline">
            <Link to={register_page}>Create an account</Link>
          </TextLink>{" "}
          to save your choice.
        </p>
      ) : null}
      <p className="font-sm text-secondary m-0">
        Traditional forms adapted from{" "}
        <TextLink asChild className="text-underline">
          <a href={CEDICT_URL} target="_blank" rel="noopener noreferrer">
            CC-CEDICT (MDBG)
          </a>
        </TextLink>
        ,{" "}
        <TextLink asChild className="text-underline">
          <a href={LICENSE_URL} target="_blank" rel="noopener noreferrer">
            CC BY-SA 4.0
          </a>
        </TextLink>
      </p>
    </Box>
  );
}
