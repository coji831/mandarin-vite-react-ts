/**
 * @file apps/frontend/src/shared/script/loadScriptMap.ts
 * @description The only import of the generated script map (Story 49-3). The import is dynamic so
 * the map is its own chunk, downloaded only when a learner reads traditional characters.
 */
import type { ScriptMap } from "./convert";

export async function loadScriptMap(): Promise<ScriptMap> {
  const module = await import("./scriptMap.generated.json");
  return module.default;
}
