/**
 * @file hooks/useCharacterHubTabs.ts
 * @description Active tab state for CharacterHub. Defaults to the story tab.
 */

import { useState } from "react";

export type HubTab = "words" | "story";

export interface UseCharacterHubTabsResult {
  activeTab: HubTab;
  setActiveTab: (tab: HubTab) => void;
}

export function useCharacterHubTabs(): UseCharacterHubTabsResult {
  const [activeTab, setActiveTab] = useState<HubTab>("story");
  return { activeTab, setActiveTab };
}
