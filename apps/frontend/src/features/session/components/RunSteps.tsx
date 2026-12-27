/**
 * @file features/session/components/RunSteps.tsx
 * @description Bodies of the daily-run screens front, answer, miss and read (Epic 51 / Story 51-6). The frame and the
 *   main and skip buttons come from `RunFrame`; these render the content. Read uses the reader's `SentenceDisplay`
 *   and `useAudioItemPlayback`; a tapped word opens the session word sheet (51-3).
 */
import { useState } from "react";
import { Box } from "@coji831/spine-react";
import { Button } from "shared/components";
import { useAudioItemPlayback } from "shared/hooks";
import { SentenceDisplay } from "../../readers";
import type { SentenceData } from "../../readers/components/SentenceDisplay";
import type { Rating, ReviewItem } from "../../review/types";
import { RUN_COPY } from "../constants/runCopy";
import { markPinyin, toneLabel } from "../utils/pinyinMarks";
import type { RatingStatus } from "../hooks/useSessionRun";
import type { RunPassage } from "../services/runService";
import { WordSheet } from "./WordSheet";

export function FrontBody({ hasItem }: { hasItem: boolean }) {
  return (
    <section className="flex-col gap-sm">
      <p className="font-lg fw-600 text-primary m-0">
        {hasItem ? RUN_COPY.promptFront : RUN_COPY.noItem}
      </p>
    </section>
  );
}

export function AnswerBody({
  item,
  onRate,
}: {
  item: ReviewItem;
  onRate: (rating: Rating) => void;
}) {
  const pinyin = markPinyin(item.plainPinyin ?? item.front, item.correctTone ?? 0);
  return (
    <section className="flex-col gap-sm">
      <p className="font-lg fw-600 text-primary m-0">
        {item.meaning ? `${pinyin} · ${item.meaning}` : pinyin}
      </p>
      <div className="flex gap-sm">
        <Button variant="secondary" onClick={() => onRate("again")}>
          {RUN_COPY.again}
        </Button>
        <Button variant="secondary" onClick={() => onRate("good")}>
          {RUN_COPY.good}
        </Button>
        <Button variant="secondary" onClick={() => onRate("easy")}>
          {RUN_COPY.easy}
        </Button>
      </div>
    </section>
  );
}

/**
 * stub: "Play slowly" plays at normal speed. No slow-playback source exists yet; replaced by epic 54 (the reader owns playback).
 */
export function MissBody({ item, saved }: { item: ReviewItem; saved: boolean }) {
  const tone = item.correctTone ?? 0;
  const pinyin = markPinyin(item.plainPinyin ?? item.front, tone);
  const { play, isLoading } = useAudioItemPlayback();
  return (
    <section className="flex-col gap-sm">
      <p className="font-lg fw-600 text-primary m-0">{`${pinyin}: ${toneLabel(tone)}`}</p>
      <Box as="section" variant="card" padding="lg">
        <p className="font-sm text-secondary m-0">{RUN_COPY.missTip}</p>
      </Box>
      <Button
        variant="secondary"
        disabled={!item.character || isLoading}
        onClick={() => item.character && play(item.character, { textIsChinese: true })}
      >
        {RUN_COPY.playSlowly}
      </Button>
      {saved ? <p className="font-sm text-secondary m-0">{RUN_COPY.savedAsAgain}</p> : null}
    </section>
  );
}

/**
 * The read step shows the first library passage (stub: replaced by epic 54, which owns the passage source). "Show meaning"
 * reveals the sentence pinyin, since the passage has no sentence translation (stub: replaced by epic 54).
 */
export function ReadBody({
  passage,
  rated,
}: {
  passage: RunPassage | null;
  /** The rating status on read-rated; null on the plain read step. */
  rated: RatingStatus | null;
}) {
  const { play, isLoading } = useAudioItemPlayback();
  const [showMeaning, setShowMeaning] = useState(false);
  const [openGlyph, setOpenGlyph] = useState<string | null>(null);

  if (!passage || !passage.sentence) {
    return <p className="font-sm text-secondary m-0">{RUN_COPY.noPassage}</p>;
  }
  const sentence: SentenceData = passage.sentence;
  const knownPercent =
    passage.knownWordRatio === null ? null : Math.round(passage.knownWordRatio * 100);

  return (
    <section className="flex-col gap-sm">
      {knownPercent === null ? null : (
        <p className="font-sm text-secondary m-0">{`${knownPercent}% ${RUN_COPY.wordsKnownSuffix}`}</p>
      )}
      <SentenceDisplay sentence={sentence} onPopoverOpen={(glyph) => setOpenGlyph(glyph)} />
      <div className="flex gap-sm">
        <Button
          variant="secondary"
          aria-expanded={showMeaning}
          onClick={() => setShowMeaning((open) => !open)}
        >
          {RUN_COPY.showMeaning}
        </Button>
        <Button
          variant="secondary"
          disabled={isLoading}
          onClick={() => play(sentence.text, { textIsChinese: true })}
        >
          {RUN_COPY.play}
        </Button>
      </div>
      {showMeaning ? <p className="font-sm text-secondary m-0">{sentence.pinyin ?? ""}</p> : null}
      {rated === "saved" ? (
        <p className="font-sm text-secondary m-0">{RUN_COPY.answerSaved}</p>
      ) : null}
      {rated === "kept" ? (
        <p className="font-sm text-secondary m-0">{RUN_COPY.answerKept}</p>
      ) : null}
      {openGlyph !== null ? (
        <WordSheet isOpen onClose={() => setOpenGlyph(null)} glyph={openGlyph} />
      ) : null}
    </section>
  );
}
