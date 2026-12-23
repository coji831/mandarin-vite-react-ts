/**
 * @file MnemonicEditing.tsx
 * @description Editing state for the Mnemonic section.
 * Story 20.2: Mnemonic Display UI
 */

import { Textarea } from "@coji831/spine-react";
import { Button, Icon } from "shared/components";
import { useMnemonicStore } from "../../stores/mnemonicStore";
import { useHanzi } from "shared/hooks";

type MnemonicEditingProps = {
  character: string;
  story: string;
  onSave: (story: string) => void;
  onCancelEdit: () => void;
  isSaving?: boolean;
};

export function MnemonicEditing({
  character,
  story,
  onSave,
  onCancelEdit,
  isSaving = false,
}: MnemonicEditingProps) {
  const updateEdit = useMnemonicStore((s) => s.updateEdit);
  const { text } = useHanzi();

  return (
    <div className="hub-mnemonic-section" aria-label={`Editing mnemonic for ${text(character)}`}>
      <Textarea
        value={story}
        onChange={(newValue) => updateEdit(newValue)}
        placeholder="Write your mnemonic story…"
        maxLength={5000}
        rows={4}
        aria-label="Mnemonic story editor"
        disabled={isSaving}
      />
      <div className="flex gap-xs mt-xs">
        <Button
          variant="primary"
          size="sm"
          onClick={() => onSave(story)}
          aria-label="Save mnemonic story"
          loading={isSaving}
          disabled={isSaving}
        >
          <Icon name="save" size={16} aria-hidden />
          {isSaving ? "Saving…" : "Save"}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={onCancelEdit}
          aria-label="Cancel editing"
          disabled={isSaving}
        >
          <Icon name="cross" size={16} aria-hidden />
          Cancel
        </Button>
      </div>
    </div>
  );
}
