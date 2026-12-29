/**
 * @file services/characterDecompositionService.ts
 * @description API service for the reader character sheet (Epic 54 / Story 54-4).
 *
 * - `fetchCharacterDecomposition` — GET /v1/characters/:glyph/decomposition. A 404 means the
 *   glyph is not in the character table (not an error): it resolves to `null` so the sheet can
 *   show no parts. Every other failure rethrows.
 *
 * Follows the service layer pattern: every HTTP request goes through a service file.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { apiClient } from "shared/api";
import type { CharacterDecompositionResponse } from "../types/api";

export async function fetchCharacterDecomposition(
  glyph: string,
): Promise<CharacterDecompositionResponse | null> {
  try {
    const response = await apiClient.get(ROUTE_PATTERNS.charactersDecomposition(glyph), {
      timeout: 10000,
    });
    return response.data.data ?? response.data;
  } catch (error) {
    if ((error as { response?: { status?: number } }).response?.status === 404) {
      return null;
    }
    throw error;
  }
}
