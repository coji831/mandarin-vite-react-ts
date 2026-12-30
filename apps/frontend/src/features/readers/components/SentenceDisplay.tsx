/**
 * @file SentenceDisplay.tsx
 * @description One sentence of the reader (Epic 54 / Story 54-3).
 *
 * Every word is a button at least 44px high (`--sp-control-height`) that opens the word sheet.
 * Punctuation is never tappable and never wraps alone: it is attached to the word it follows
 * inside a no-wrap unit. "Show pinyin" adds the sentence's pinyin line and "Show meaning" adds
 * its translation; both are controlled by the page, so the sentence looks the same in every
 * server mode. The sentence being played is highlighted (`isActive`).
 */
import { memo } from "react";
import { Button } from "@coji831/spine-react";
import { useHanzi } from "shared/hooks";
import { groupSentenceUnits } from "../utils/sentenceUnits";
import "./SentenceDisplay.css";

export type SentenceWord = {
  glyph: string;
  /** Server flag; not used for rendering. Every word is a button in the reader. */
  isKnown?: boolean;
  hskLevel?: number;
  pinyin?: string;
  pillEligible?: boolean;
  pillRank?: number | null;
};

export type SentenceData = {
  index: number;
  text: string;
  /** Sentence pinyin; present in every server mode (Story 54-3). */
  pinyin?: string;
  /** English translation; null or absent when the passage has none. */
  translation?: string | null;
  words: SentenceWord[];
};

export type SentenceDisplayProps = {
  sentence: SentenceData;
  /** This sentence is the one the audio is playing. */
  isActive: boolean;
  /** "Show pinyin" is on. */
  showPinyin: boolean;
  /** "Show meaning" is on. */
  showMeaning: boolean;
  /** A word was tapped: the page opens the word sheet at this glyph. */
  onWordOpen: (glyph: string, rect: DOMRect) => void;
};

function SentenceWordButton({
  glyph,
  tail,
  onWordOpen,
}: {
  glyph: string;
  tail: string;
  onWordOpen: SentenceDisplayProps["onWordOpen"];
}) {
  const { text, lang } = useHanzi();
  const shown = text(glyph);
  return (
    <span className="sentence-unit whitespace-nowrap">
      <Button
        variant="secondary"
        size="md"
        className="sentence-word"
        onClick={(event) => onWordOpen(glyph, event.currentTarget.getBoundingClientRect())}
      >
        {lang ? <span lang={lang}>{shown}</span> : shown}
      </Button>
      {tail && <span className="sentence-word--punct whitespace-nowrap">{tail}</span>}
    </span>
  );
}

export const SentenceDisplay = memo(function SentenceDisplay({
  sentence,
  isActive,
  showPinyin,
  showMeaning,
  onWordOpen,
}: SentenceDisplayProps) {
  const { lang } = useHanzi();
  const units = groupSentenceUnits(sentence.words);
  const hasMeaning = Boolean(sentence.translation);

  return (
    <div
      className={[
        "sentence-display",
        "flex-col",
        "gap-xs",
        "py-sm",
        isActive ? "sentence-display--active" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-sentence-index={sentence.index}
      aria-current={isActive ? "step" : undefined}
    >
      <div
        className="sentence-display__text flex flex-wrap justify-center gap-xs"
        lang={lang || undefined}
      >
        {units.map((unit, idx) =>
          unit.kind === "word" ? (
            <SentenceWordButton
              key={`${unit.glyph}-${idx}`}
              glyph={unit.glyph}
              tail={unit.tail}
              onWordOpen={onWordOpen}
            />
          ) : (
            <span key={`punct-${idx}`} className="sentence-word--punct whitespace-nowrap">
              {unit.text}
            </span>
          ),
        )}
      </div>

      {showPinyin && sentence.pinyin && (
        <div className="sentence-display__pinyin font-sm text-secondary lh-1-4" aria-label="Pinyin">
          {sentence.pinyin}
        </div>
      )}

      {showMeaning && hasMeaning && (
        <p className="sentence-display__meaning font-sm text-secondary m-0">
          {sentence.translation}
        </p>
      )}
    </div>
  );
});
