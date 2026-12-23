/**
 * @file features/script-preference/components/ScriptPreferenceCard.tsx
 * @description The settings "Characters" card wired to the script store (Story 49-3).
 */
import { useScriptPreference } from "../hooks/useScriptPreference";
import { ScriptPreferenceCardView } from "./ScriptPreferenceCardView";

export interface ScriptPreferenceCardProps {
  isGuest: boolean;
}

export function ScriptPreferenceCard({ isGuest }: ScriptPreferenceCardProps) {
  const preference = useScriptPreference(isGuest);
  return <ScriptPreferenceCardView isGuest={isGuest} {...preference} />;
}
