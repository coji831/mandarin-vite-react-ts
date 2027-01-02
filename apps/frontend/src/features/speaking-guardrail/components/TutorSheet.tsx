/**
 * @file components/TutorSheet.tsx
 * @description The "Talk with a tutor" sheet (Epic 56 Story 56-4): iTalki and Preply, each opening in a new tab with
 *   `rel="noopener noreferrer"` and no tracking parameter.
 */
import { Button as SpineButton } from "@coji831/spine-react";
import { SPEAKING_TUTOR_LINKS } from "@mandarin/shared-constants";
import { Sheet } from "shared/components";
import { TUTOR_TITLE } from "../constants";

export interface TutorSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export function TutorSheet({ isOpen, onClose }: TutorSheetProps) {
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={TUTOR_TITLE}>
      <div className="flex-col gap-sm">
        {SPEAKING_TUTOR_LINKS.map((link) => (
          <SpineButton asChild key={link.id} variant="secondary">
            <a href={link.url} target="_blank" rel="noopener noreferrer">
              {link.label}
            </a>
          </SpineButton>
        ))}
      </div>
    </Sheet>
  );
}
