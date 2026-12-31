/**
 * @file hooks/useMnemonicRegenerate.ts
 * @description Regenerate-with-confirm state for HubMnemonicSection. An edited story asks
 * for confirmation before it is replaced; an unedited one regenerates at once.
 * Story 18.5: Character Detail Hub
 */

import { useCallback, useState } from "react";

export interface MnemonicRegenerateSource {
  type: string;
  isEdited?: boolean;
}

export interface UseMnemonicRegenerateOptions {
  state: MnemonicRegenerateSource;
  character: string;
  generateMnemonic: (character: string) => void;
}

export function useMnemonicRegenerate({
  state,
  character,
  generateMnemonic,
}: UseMnemonicRegenerateOptions) {
  const [showRegenerateConfirm, setShowRegenerateConfirm] = useState(false);

  const handleRegenerate = useCallback(() => {
    if (state.type === "Display" && state.isEdited) {
      setShowRegenerateConfirm(true);
    } else {
      generateMnemonic(character);
    }
  }, [state, character, generateMnemonic]);

  const handleConfirmRegenerate = useCallback(() => {
    setShowRegenerateConfirm(false);
    generateMnemonic(character);
  }, [character, generateMnemonic]);

  const handleCancelRegenerate = useCallback(() => {
    setShowRegenerateConfirm(false);
  }, []);

  return {
    showRegenerateConfirm,
    handleRegenerate,
    handleConfirmRegenerate,
    handleCancelRegenerate,
  };
}
