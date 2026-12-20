/**
 * @file services/imeDrillService.ts
 * @description API service for the Pinyin-IME drill (Epic 40 / Story 40-7).
 *
 * - `fetchCharacterHomophones` — GET /v1/characters/:glyph/homophones. The drill's
 *   Pinyin prompt and its distractor candidates come from here.
 * - `verifyTypingCandidate` — POST /v1/study/typing/verify. The server decides
 *   `is_correct` and records a wrong candidate against `digital_recognition`.
 *   The client never decides correctness.
 *
 * Follows the service layer pattern: every HTTP request goes through a service file.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { apiClient } from "shared/api";
import type { CharacterHomophonesResponse, TypingVerifyResponse } from "../types/api";

/** GET /v1/characters/:glyph/homophones. Public read; the glyph is URL-encoded. */
export async function fetchCharacterHomophones(
  glyph: string,
): Promise<CharacterHomophonesResponse> {
  const response = await apiClient.get(
    ROUTE_PATTERNS.charactersHomophones(encodeURIComponent(glyph)),
    {
      timeout: 10000,
    },
  );
  return response.data.data ?? response.data;
}

/** POST /v1/study/typing/verify. Authenticated; a guest is never asked. */
export async function verifyTypingCandidate(
  itemId: string,
  candidate: string,
): Promise<TypingVerifyResponse> {
  const response = await apiClient.post(
    ROUTE_PATTERNS.studyTypingVerify,
    { itemId, candidate },
    { timeout: 10000 },
  );
  return response.data.data ?? response.data;
}
