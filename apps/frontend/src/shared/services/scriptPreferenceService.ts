/**
 * @file shared/services/scriptPreferenceService.ts
 * @description The only `apiClient` caller for the script preference (Story 49-3). Route:
 * `ROUTE_PATTERNS.preferencesScript` (auth required, `{ success, data }` envelope).
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type {
  ScriptPreference,
  ScriptPreferenceEnvelope,
  ScriptPreferenceUpdate,
} from "@mandarin/shared-types";
import { apiClient } from "../api/axiosClient";

/** GET /v1/preferences/script: the stored choice; an unset preference reads as simplified. */
export async function fetchScriptPreference(): Promise<ScriptPreference> {
  const response = await apiClient.get<ScriptPreferenceEnvelope>(ROUTE_PATTERNS.preferencesScript);
  return response.data.data.script;
}

/** PUT /v1/preferences/script: saves the choice and returns the stored value. */
export async function putScriptPreference(script: ScriptPreference): Promise<ScriptPreference> {
  const body: ScriptPreferenceUpdate = { script };
  const response = await apiClient.put<ScriptPreferenceEnvelope>(
    ROUTE_PATTERNS.preferencesScript,
    body,
  );
  return response.data.data.script;
}
