/**
 * @file features/session/components/WordSheet.tsx
 * @description The word sheet of a session (Epic 51 / Story 51-3): one word opened in the
 * shared `Sheet` (epic 50). Frame: the word and pinyin in the title row (Close is the
 * sheet's header Close), the gloss with "(in this sentence)", then Play and Save, both
 * `Button` `secondary`. State lives in `useWordSheet`; this component renders it.
 *
 * The sheet is keyed by glyph, so a save or lookup state never carries from one word to
 * the next. States: lookup loading, ready, missing ("No definition yet"), error and
 * offline; Save: default, saving, saved, error, offline, unauthorized (sign-in link) and
 * the no-track case (link to choose a goal), as `CharacterSheet` does on the reader.
 */
import { Button, Skeleton, TextLink } from "@coji831/spine-react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Sheet } from "shared/components";
import { login_page, start_page } from "shared/constants";
import { useHanzi } from "shared/hooks";
import { useRecordReveal } from "../../readers/hooks/useRecordReveal";
import { RUN_COPY } from "../constants/runCopy";
import { useWordSheet } from "../hooks/useWordSheet";
import "./RunFrame.css";

/** The word a character sheet was opened from: "From <word> (pinyin, gloss)". */
export type WordSource = {
  glyph: string;
  pinyin: string | null;
  gloss: string | null;
};

export type WordSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  /** The glyph the learner opened, exactly as the session shows it. */
  glyph: string;
  /**
   * Log the pinyin reveal once the word is known (Epic 40 / Story 40-4). The reader sets it for a
   * signed-in learner; a guest makes no reveal request.
   */
  recordReveal?: boolean;
  /** The Explain disclosure for the looked-up word (Epic 42 / 42-7). Absent when the caller has none. */
  renderExplain?: (wordId: string) => ReactNode;
  /**
   * Opens the character sheet for one character of the word (Epic 54 / Story 54-4), one button
   * per Hanzi. Only the reader passes it; the session run's sheet has no character buttons.
   */
  onOpenCharacter?: (character: string, source: WordSource) => void;
  /** A guest cannot save: the sheet asks them to sign in instead of to choose a goal. */
  isGuest?: boolean;
};

const HANZI = /\p{Script=Han}/u;

export function WordSheet(props: WordSheetProps) {
  return <WordSheetContent key={props.glyph} {...props} />;
}

function WordSheetContent({
  isOpen,
  onClose,
  glyph,
  recordReveal = false,
  renderExplain,
  onOpenCharacter,
  isGuest = false,
}: WordSheetProps) {
  const location = useLocation();
  const sheet = useWordSheet(glyph);
  useRecordReveal(sheet.word?.wordId ?? null, recordReveal);
  const { text, lang } = useHanzi();
  const { lookup, word, saveAllowed, save } = sheet;

  const shownGlyph = text(glyph);
  const title = word?.pinyin ? `${shownGlyph} ${word.pinyin}` : shownGlyph;
  const isSaving = save.state === "saving";
  const isSaved = save.state === "saved";
  const needsSignIn = isGuest && word !== null && word.saveDimension === null;
  const needsTrack = !isGuest && word !== null && word.saveDimension === null;
  const characters = Array.from(glyph).filter((ch) => HANZI.test(ch));
  const source: WordSource = { glyph, pinyin: word?.pinyin ?? null, gloss: word?.gloss ?? null };

  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={title}>
      <div className="flex-col gap-sm">
        <p lang={lang} className="font-sm text-secondary m-0">
          {lookup.status === "loading" && <Skeleton variant="line" width="120px" height="14px" />}
          {lookup.status === "ready" && word?.gloss && `${text(word.gloss)} (in this sentence)`}
          {(lookup.status === "missing" || (lookup.status === "ready" && !word?.gloss)) &&
            "No definition yet"}
        </p>

        {(lookup.status === "error" || lookup.status === "offline") && (
          <div className="flex-col gap-xs" role="alert">
            <p className="font-sm text-secondary m-0">
              {lookup.status === "offline"
                ? "You are offline. Word details need a connection."
                : "Could not load this word."}
            </p>
            <Button variant="secondary" size="md" onClick={lookup.retry}>
              Try again
            </Button>
          </div>
        )}

        <div className="flex gap-sm">
          <Button
            variant="secondary"
            size="md"
            className="flex-1"
            loading={sheet.isPlayLoading}
            aria-busy={sheet.isPlayLoading || undefined}
            onClick={sheet.play}
          >
            Play
          </Button>
          <Button
            variant="secondary"
            size="md"
            className="flex-1"
            onClick={save.save}
            disabled={!saveAllowed || isSaving || isSaved}
            loading={isSaving}
            aria-busy={isSaving || undefined}
          >
            {isSaved ? "Saved" : "Save"}
          </Button>
        </div>

        {onOpenCharacter && characters.length > 0 && (
          <div className="flex gap-sm">
            {characters.map((character) => (
              <Button
                key={character}
                variant="secondary"
                size="md"
                className="flex-1"
                onClick={() => onOpenCharacter(character, source)}
              >
                {`Character ${text(character)}`}
              </Button>
            ))}
          </div>
        )}

        {/* Status is always rendered so the announcement is not inserted with its text. */}
        <p role="status" className="font-xs text-secondary text-center m-0">
          {sheet.playUnavailable
            ? RUN_COPY.audioUnavailable
            : isSaved
              ? "Added to your review queue."
              : ""}
        </p>
        {save.state === "error" && (
          <p role="alert" className="font-xs text-center m-0">
            Could not save this word. Try again.
          </p>
        )}
        {save.state === "offline" && (
          <p role="alert" className="font-xs text-center m-0">
            You are offline. Save when you reconnect.
          </p>
        )}
        {save.state === "unauthorized" && (
          <p role="alert" className="font-xs text-secondary text-center m-0">
            <TextLink asChild>
              <Link to={login_page}>Sign in to save this word</Link>
            </TextLink>
          </p>
        )}
        {word && renderExplain && renderExplain(word.wordId)}

        {needsSignIn && (
          <p className="font-xs text-secondary text-center m-0">
            <TextLink asChild>
              <Link to={login_page} state={{ from: location.pathname + location.search }}>
                Sign in to save this word
              </Link>
            </TextLink>
          </p>
        )}
        {needsTrack && (
          <p className="font-xs text-secondary text-center m-0">
            <TextLink asChild>
              <Link to={start_page} state={{ from: location.pathname + location.search }}>
                Choose your learning goal to save words
              </Link>
            </TextLink>
          </p>
        )}
      </div>
    </Sheet>
  );
}
