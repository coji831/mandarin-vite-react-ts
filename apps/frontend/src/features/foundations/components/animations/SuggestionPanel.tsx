/**
 * @file components/SuggestionPanel.tsx
 * @description Suggested characters quick-select panel
 * Story 18.4: Stroke Order Reference & Animations
 *
 * Controlled component pattern — the suggestion list is loaded by `useSuggestionPanel`,
 * emits character selection via onSelect callback.
 * Highlights the currently active character.
 */

import { Box } from "@coji831/spine-react";
import { Button } from "shared/components";
import "./SuggestedCharacters.css";
import { useHanzi } from "shared/hooks";
import { useSuggestionPanel } from "../../hooks/useSuggestionPanel";

export interface SuggestionPanelProps {
  onSelect: (character: string) => void;
  currentCharacter: string;
  compact?: boolean;
}

export function SuggestionPanel({
  onSelect,
  currentCharacter,
  compact = false,
}: SuggestionPanelProps) {
  const suggestions = useSuggestionPanel();
  const { text, lang } = useHanzi();

  if (compact) {
    return (
      <div className="flex-center flex-wrap gap-xs">
        {suggestions.map((char) => (
          <Button
            key={char}
            variant="ghost-primary"
            size="sm"
            className={`stroke-anim-suggested-btn font-sm ${currentCharacter === char ? "stroke-anim-suggested-btn--active bg-primary-bg fw-600" : ""}`}
            onClick={() => onSelect(char)}
            aria-label={`Show stroke animation for ${text(char)}`}
          >
            {lang ? <span lang={lang}>{text(char)}</span> : text(char)}
          </Button>
        ))}
      </div>
    );
  }

  return (
    <section className="flex-col">
      <p className="font-xs text-muted m-0">
        Quick Select — click any character to see its stroke animation
      </p>
      <Box variant="dark-alt" padding="xs" className="stroke-anim-suggested flex-center flex-wrap">
        <span className="stroke-anim-suggested-label font-xs text-muted shrink-0">Suggested:</span>
        <div className="flex gap-xs flex-wrap">
          {suggestions.map((char) => (
            <Button
              key={char}
              variant="ghost-primary"
              size="sm"
              className={`stroke-anim-suggested-btn font-sm ${currentCharacter === char ? "stroke-anim-suggested-btn--active bg-primary-bg fw-600" : ""}`}
              onClick={() => onSelect(char)}
              aria-label={`Show stroke animation for ${text(char)}`}
            >
              {lang ? <span lang={lang}>{text(char)}</span> : text(char)}
            </Button>
          ))}
        </div>
      </Box>
    </section>
  );
}
