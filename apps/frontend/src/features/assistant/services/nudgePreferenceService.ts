/**
 * @file features/assistant/services/nudgePreferenceService.ts
 * @description The only `apiClient` caller for the practice-nudge opt-in (Epic 46 / Story 46-2). Hooks and the
 * store wrap these functions; components never import `apiClient`. Route: `ROUTE_PATTERNS.assistantNudgePreference`
 * (auth required, `{ success, data }` envelope; a guest gets 401, an invalid IANA zone gets 400).
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type {
  NudgePreference,
  NudgePreferenceEnvelope,
  NudgePreferenceUpdate,
} from "@mandarin/shared-types";
import { apiClient } from "shared/api";

/** GET /v1/assistant/nudge-preference — the stored choice; a missing row reads as opted out. */
export async function fetchNudgePreference(): Promise<NudgePreference> {
  const response = await apiClient.get<NudgePreferenceEnvelope>(
    ROUTE_PATTERNS.assistantNudgePreference,
  );
  return response.data.data;
}

/** PUT /v1/assistant/nudge-preference — saves `optedIn` and the learner's IANA zone. */
export async function putNudgePreference(body: NudgePreferenceUpdate): Promise<NudgePreference> {
  const response = await apiClient.put<NudgePreferenceEnvelope>(
    ROUTE_PATTERNS.assistantNudgePreference,
    body,
  );
  return response.data.data;
}
