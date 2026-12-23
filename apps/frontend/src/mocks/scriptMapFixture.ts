/**
 * @file apps/frontend/src/mocks/scriptMapFixture.ts
 * @description A small script map for component tests of traditional mode (Story 49-4).
 */
import type { ScriptMap } from "shared/script/convert";
import { useScriptStore } from "shared/store";

export const SCRIPT_MAP_FIXTURE: ScriptMap = {
  chars: { 认: "認", 学: "學", 习: "習", 爱: "愛", 马: "馬", 几: "幾", 妈: "媽", 词: "詞" },
  words: {},
  reverseChars: { 認: "认", 學: "学", 習: "习", 愛: "爱", 馬: "马", 媽: "妈", 詞: "词" },
  aliases: {},
  radicals: { 马: "馬" },
};

/** Switch the store to traditional with the fixture map; call `reset()` between tests. */
export function showTraditionalScript(): void {
  useScriptStore.setState({ script: "traditional", map: SCRIPT_MAP_FIXTURE });
}
