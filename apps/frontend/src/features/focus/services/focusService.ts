/**
 * @file features/focus/services/focusService.ts
 * @description The only `apiClient` caller for the learner focus (Epic 51 / Story 51-1). Route:
 *   `ROUTE_PATTERNS.preferencesFocus` (auth required, `{ success, data }` envelope). Components never import
 *   `apiClient`; the `useFocus` hook calls these functions.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { Focus, FocusEnvelope, FocusUpdate } from "@mandarin/shared-types";
import { apiClient } from "shared/api";

/** GET /v1/preferences/focus: the stored focus; an unset focus reads as everyday. */
export async function fetchFocus(): Promise<Focus> {
  const response = await apiClient.get<FocusEnvelope>(ROUTE_PATTERNS.preferencesFocus);
  return response.data.data.focus;
}

/** PUT /v1/preferences/focus: saves the focus and returns the stored value. */
export async function putFocus(focus: Focus): Promise<Focus> {
  const body: FocusUpdate = { focus };
  const response = await apiClient.put<FocusEnvelope>(ROUTE_PATTERNS.preferencesFocus, body);
  return response.data.data.focus;
}
