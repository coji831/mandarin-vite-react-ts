/**
 * @file features/session/components/RunSteps.tsx
 * @description Bodies of the daily-run screens front, answer, miss and read (Epic 51 / Story 51-6). The frame and the
 *   main and skip buttons come from `RunFrame`; these render the content. Read uses the reader's `SentenceDisplay`
 *   and `useAudioItemPlayback`; a tapped word opens the session word sheet (51-3).
 */
import { useState, type ReactNode } from "react";
import { Alert } from "@coji831/spine-react";
import type { SessionRunItem } from "@mandarin/shared-types";
import { Button } from "shared/components";
import { useAudioStore } from "shared/store";
// Direct file imports, not the readers barrel: the readers barrel exports the components barrel,
// which reaches back into the session feature, so a barrel import here closes a module cycle.
import { SentenceDisplay, type SentenceData } from "../../readers/components/SentenceDisplay";
import { PLAYBACK_SPEEDS } from "../../readers/constants/audio";
import type { Rating } from "../../review/types";
import { RUN_COPY } from "../constants/runCopy";
import { readPinyin, toneNames } from "../utils/pinyinMarks";
import { missTip } from "../utils/missTip";
import { useRunAudio } from "../hooks/useRunAudio";
import type { RatingStatus } from "../hooks/useSessionRun";
import type { RunPassage } from "../services/runService";
import { WordSheet } from "./WordSheet";

/** Says that a Play button made no sound. Always rendered, so the text is announced when it arrives. */
function AudioStatusLine({ unavailable }: { unavailable: boolean }) {
  return (
    <p role="status" className="font-sm text-secondary text-center m-0">
      {unavailable ? RUN_COPY.audioUnavailable : ""}
    </p>
  );
}

/** The word under review, large and centred. */
export function RunWord({ item }: { item: SessionRunItem }) {
  return (
    <p className="text-center font-4xl fw-600 text-primary m-0" lang="zh-Hans">
      {item.character}
    </p>
  );
}

/** "xǐhuan · to like" */
export function pinyinLine(item: SessionRunItem): string {
  const { marked } = readPinyin(item.pinyin);
  return item.meaning ? `${marked} · ${item.meaning}` : marked;
}

export function FrontBody({
  item,
  note,
}: {
  item: SessionRunItem | null;
  /** A line under the prompt ("New word · 120 left at HSK 1"). */
  note?: ReactNode;
}) {
  if (!item) return <p className="font-lg fw-600 text-primary m-0">{RUN_COPY.noItem}</p>;
  return (
    <section className="flex-col gap-sm">
      <RunWord item={item} />
      <p className="font-md text-primary m-0">{RUN_COPY.promptFront}</p>
      {note}
    </section>
  );
}

export function AnswerBody({ item }: { item: SessionRunItem }) {
  return (
    <section className="flex-col gap-sm">
      <RunWord item={item} />
      <p className="font-lg fw-600 text-primary m-0">{pinyinLine(item)}</p>
    </section>
  );
}

/** "Report" (disabled: feedback is epic 57) above Again, Good and Easy, at the bottom of the answer screens. */
export function RatingActions({ onRate }: { onRate: (rating: Rating) => void }) {
  return (
    <>
      <Button variant="secondary" disabled>
        {RUN_COPY.report}
      </Button>
      <div className="flex gap-sm">
        <Button variant="secondary" className="flex-1" onClick={() => onRate("again")}>
          {RUN_COPY.again}
        </Button>
        <Button variant="secondary" className="flex-1" onClick={() => onRate("good")}>
          {RUN_COPY.good}
        </Button>
        <Button variant="secondary" className="flex-1" onClick={() => onRate("easy")}>
          {RUN_COPY.easy}
        </Button>
      </div>
    </>
  );
}

export function MissBody({ item, saved }: { item: SessionRunItem; saved: boolean }) {
  const { marked, tones } = readPinyin(item.pinyin);
  const { play, isLoading, unavailable } = useRunAudio();
  return (
    <section className="flex-col gap-sm">
      <RunWord item={item} />
      <p className="font-lg fw-600 text-primary m-0">{`${marked}: ${toneNames(tones)}`}</p>
      <Alert tone="neutral" title={missTip(tones)}>
        <Button
          variant="secondary"
          className="w-full"
          disabled={isLoading}
          onClick={() => play(item.character, PLAYBACK_SPEEDS[0])}
        >
          {RUN_COPY.playSlowly}
        </Button>
      </Alert>
      <AudioStatusLine unavailable={unavailable} />
      {saved ? <p className="font-sm text-secondary m-0">{RUN_COPY.savedAsAgain}</p> : null}
    </section>
  );
}

/**
 * The read step shows the run's text (Epic 54 / Story 54-6): its first sentence, the learner's share of known words, and
 * "Show meaning", which reveals the sentence's English translation. The translation control is left out when the text
 * has no translation.
 */
export function ReadBody({
  passage,
  failed = false,
  rated,
}: {
  passage: RunPassage | null;
  failed?: boolean;
  /** The rating status on read-rated; null on the plain read step. */
  rated: RatingStatus | null;
}) {
  const [showMeaning, setShowMeaning] = useState(false);
  const [openGlyph, setOpenGlyph] = useState<string | null>(null);
  const playingIndex = useAudioStore((s) => s.currentIndex);

  if (!passage || !passage.sentence) {
    return (
      <p className="font-sm text-secondary m-0">
        {failed ? RUN_COPY.passageFailed : RUN_COPY.noPassage}
      </p>
    );
  }
  const sentence: SentenceData = passage.sentence;
  const knownPercent = passage.knownShare === null ? null : Math.round(passage.knownShare * 100);

  return (
    <section className="flex-col gap-sm">
      {knownPercent === null ? null : (
        <p className="font-sm text-secondary m-0">{`${knownPercent}% ${RUN_COPY.wordsKnownSuffix}`}</p>
      )}
      <SentenceDisplay
        sentence={sentence}
        isActive={playingIndex === sentence.index}
        showPinyin={false}
        showMeaning={false}
        onWordOpen={(glyph) => setOpenGlyph(glyph)}
      />
      {passage.translation === null ? null : (
        <>
          <Button
            variant="secondary"
            aria-expanded={showMeaning}
            onClick={() => setShowMeaning((open) => !open)}
          >
            {RUN_COPY.showMeaning}
          </Button>
          {showMeaning ? <p className="font-sm text-secondary m-0">{passage.translation}</p> : null}
        </>
      )}
      {rated !== null && rated !== "sending" ? (
        <p className="font-sm text-secondary m-0">{RUN_COPY.answerSaved}</p>
      ) : null}
      {openGlyph !== null ? (
        <WordSheet isOpen onClose={() => setOpenGlyph(null)} glyph={openGlyph} />
      ) : null}
    </section>
  );
}

/** "Play" for the passage sentence, at normal speed. */
export function PlayPassage({ text }: { text: string }) {
  const { play, isLoading, unavailable } = useRunAudio();
  return (
    <>
      <AudioStatusLine unavailable={unavailable} />
      <Button variant="secondary" disabled={isLoading} onClick={() => play(text)}>
        {RUN_COPY.play}
      </Button>
    </>
  );
}
