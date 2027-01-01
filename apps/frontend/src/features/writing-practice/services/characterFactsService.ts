/**
 * @file services/characterFactsService.ts
 * @description The pinyin and short meaning of a character, for the picks and the prompt of the `write` frame. The
 * public character route (`charactersByGlyph`) answers for guests too.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { apiClient } from "shared/api";
import type { CharacterFacts } from "../types";

type CharacterPayload = {
  readings?: { pinyin: string }[];
  definition?: string | null;
};

export async function fetchCharacterFacts(glyph: string): Promise<CharacterFacts> {
  const response = await apiClient.get<CharacterPayload & { data?: CharacterPayload }>(
    ROUTE_PATTERNS.charactersByGlyph(glyph),
  );
  const character = response.data.data ?? response.data;
  return {
    pinyin: character.readings?.[0]?.pinyin ?? "",
    meaning: character.definition?.split(";")[0]?.trim() ?? "",
  };
}
