/**
 * @file hooks/index.ts
 * @description Barrel exports for Character Hub hooks
 */

export { useCharacterDetail } from "./useCharacterDetail";
export type { CharacterDetailResult } from "./useCharacterDetail";
// useCharacterHub removed — consumers migrated to openHub() from shared/hub-entry
export { useMergedRadicals } from "./useMergedRadicals";
export type { RadicalEntry } from "./useMergedRadicals";
export { useCharacterHubTabs } from "./useCharacterHubTabs";
export type { HubTab, UseCharacterHubTabsResult } from "./useCharacterHubTabs";
export { useHubActions } from "./useHubActions";
export type { UseHubActionsResult, FailedAction } from "./useHubActions";
export { useMnemonicRegenerate } from "./useMnemonicRegenerate";
export type {
  MnemonicRegenerateSource,
  UseMnemonicRegenerateOptions,
} from "./useMnemonicRegenerate";
