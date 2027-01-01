/**
 * @file components/ExampleCharGrid.tsx
 * @description Scrollable list of example character rows with audio + hub actions
 * Story 19.2: Radical Detail Card
 * VisFix W6a: Long lists are paginated — the first PAGE_SIZE rows render with a
 * "Show more" button that reveals the rest. The custom-scrollbar inner scroll is kept.
 * Pagination state lives in `useExampleCharGrid`.
 */

import { Button } from "shared/components";
import { ExampleCharCell } from "./ExampleCharCell";
import { useExampleCharGrid } from "../hooks/useExampleCharGrid";
import "./ExampleCharGrid.css";

interface ExampleCharGridProps {
  characters: Array<{
    glyph: string;
    pinyin: string;
    meaning: string;
    classification?: string | null;
    etymology?: string | null;
  }>;
}

export function ExampleCharGrid({ characters }: ExampleCharGridProps) {
  const { visibleCharacters, hiddenCount, canShowMore, showMore } = useExampleCharGrid(characters);

  return (
    <div className="example-char-section flex flex-col">
      <div className="example-char-section__header">
        <h3 className="font-md text-primary m-0">Example Characters</h3>
        <p className="font-xs text-secondary m-0">Characters containing this radical</p>
      </div>

      <div
        className="example-char-list custom-scrollbar flex-col radius-sm border-1 border-surface"
        role="list"
        aria-label="Example characters"
      >
        {visibleCharacters.map((ch) => (
          <ExampleCharCell
            key={ch.glyph}
            character={ch.glyph}
            pinyin={ch.pinyin}
            meaning={ch.meaning}
            classification={ch.classification}
            etymology={ch.etymology}
          />
        ))}
      </div>

      {canShowMore && (
        <div className="example-char-section__more flex justify-center p-sm">
          <Button variant="secondary" size="sm" onClick={showMore}>
            Show more ({hiddenCount} more)
          </Button>
        </div>
      )}
    </div>
  );
}
