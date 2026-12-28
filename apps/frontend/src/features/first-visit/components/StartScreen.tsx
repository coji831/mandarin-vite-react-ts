/**
 * @file features/first-visit/components/StartScreen.tsx
 * @description Container for the start screen (Epic 52 / Story 52-2). Owns `useStartChoice` and passes its state to
 *   the presentational `StartScreenView`.
 */
import { useStartChoice } from "../hooks/useStartChoice";
import { StartScreenView } from "./StartScreenView";

export function StartScreen() {
  const { choice, ready, pending, saveFailed, setChoice, handleContinue, handleSkip } =
    useStartChoice();

  return (
    <StartScreenView
      choice={choice}
      onChoiceChange={setChoice}
      saving={pending === "continue"}
      disabled={!ready || pending !== null}
      saveFailed={saveFailed}
      onContinue={() => void handleContinue()}
      onSkip={() => void handleSkip()}
    />
  );
}
