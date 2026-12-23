/**
 * @file apps/frontend/src/features/character-hub/hooks/useTraditionalForm.ts
 * @description The traditional form of a character in either script mode, for the hub's script badge
 * (Story 49-5).
 *
 * The badge also shows in simplified mode, so opening the hub loads the lazy script map; the badge
 * and the converted glyph then read one source.
 */
import { useEffect } from "react";
import { toTraditional } from "shared/script/convert";
import { useScriptStore } from "shared/store";

/** Returns `character` unchanged while the map is not loaded. */
export function useTraditionalForm(character: string): string {
  const map = useScriptStore((state) => state.map);
  const loadMap = useScriptStore((state) => state.loadMap);

  useEffect(() => {
    void loadMap();
  }, [loadMap]);

  return map ? toTraditional(character, map) : character;
}
