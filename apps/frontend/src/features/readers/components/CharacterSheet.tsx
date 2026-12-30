/**
 * @file features/readers/components/CharacterSheet.tsx
 * @description The character sheet of the reader (Epic 54 / Story 54-4): one character of a
 * tapped word, opened in the shared `Sheet`. Frame `char-*`: the character in the title (Close
 * is the sheet's header Close), "From <word> (pinyin, gloss)", the parts with their meanings
 * (a radical part links to the radical library), then Play and Save.
 *
 * Save saves the one-character word when the dictionary has it; when it has no row, Save is
 * disabled with "No card for this character yet" (`char-nosave`). The data comes from the hooks
 * only: the lookup and save of the word sheet, the decomposition, and the session's audio.
 */
import { Button, Skeleton, TextLink } from "@coji831/spine-react";
import { Link, useLocation } from "react-router-dom";
import { Sheet } from "shared/components";
import { library_radicals, login_page, start_page } from "shared/constants";
import { useHanzi } from "shared/hooks";
// Direct file imports, not the session barrel: the session barrel exports SessionRunView, which
// imports this feature's barrel, so a barrel import here closes a module cycle.
import { RUN_COPY } from "../../session/constants/runCopy";
import { useRunAudio } from "../../session/hooks/useRunAudio";
import type { WordSource } from "../../session/components/WordSheet";
import type { CharacterComponentApiResponse } from "../types/api";
import { useCharacterDecomposition } from "../hooks/useCharacterDecomposition";
import { useSaveWord } from "../hooks/useSaveWord";
import { useWordLookup } from "../hooks/useWordLookup";

export type CharacterSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  /** The character the learner opened. */
  glyph: string;
  /** The word the character was opened from, for the "From <word>" line. */
  source: WordSource;
  /** A guest cannot save: the sheet asks them to sign in instead of to choose a goal. */
  isGuest?: boolean;
};

export function CharacterSheet(props: CharacterSheetProps) {
  return <CharacterSheetContent key={props.glyph} {...props} />;
}

/** A part as shown: its glyph, then its meaning when the dictionary has one. */
function partLabel(part: CharacterComponentApiResponse, text: (glyph: string) => string): string {
  return part.meaning ? `${text(part.glyph)} ${part.meaning}` : text(part.glyph);
}

/** "From 你 (nǐ, you)"; the pinyin and gloss drop out when the word has none. */
function fromLine(source: WordSource, shown: string): string {
  const detail = [source.pinyin, source.gloss].filter(Boolean).join(", ");
  return detail ? `From ${shown} (${detail})` : `From ${shown}`;
}

function CharacterSheetContent({
  isOpen,
  onClose,
  glyph,
  source,
  isGuest = false,
}: CharacterSheetProps) {
  const location = useLocation();
  const { text, lang } = useHanzi();
  const lookup = useWordLookup(glyph);
  const word = lookup.data;
  const saveAllowed = word !== null && word.saveDimension !== null;
  const save = useSaveWord(word?.wordId ?? null, saveAllowed);
  const decomposition = useCharacterDecomposition(glyph);
  const audio = useRunAudio();

  const shownGlyph = text(glyph);
  const isSaving = save.state === "saving";
  const isSaved = save.state === "saved";
  const needsSignIn = isGuest && word !== null && word.saveDimension === null;
  const needsTrack = !isGuest && word !== null && word.saveDimension === null;
  const noCard = lookup.status === "missing";
  const radicalParts = decomposition.parts.filter((part) => part.isRadical);

  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={`${shownGlyph} · character`}>
      <div className="flex-col gap-sm">
        <p lang={lang} className="font-sm text-secondary m-0">
          {fromLine(source, text(source.glyph))}
        </p>

        {decomposition.status === "loading" && (
          <Skeleton variant="line" width="calc(var(--space-xl) * 5)" height="var(--font-sm)" />
        )}
        {decomposition.status === "ready" && decomposition.parts.length > 0 && (
          <div className="flex-col gap-xs">
            <p lang={lang} className="font-sm m-0">
              {`Parts: ${decomposition.parts.map((part) => partLabel(part, text)).join(", ")}`}
            </p>
            {radicalParts.length > 0 && (
              <div className="flex-col gap-sm">
                {radicalParts.map((part, index) => (
                  <Button key={`${part.glyph}-${index}`} asChild variant="secondary" size="md">
                    <Link to={library_radicals}>{partLabel(part, text)}</Link>
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}
        {(decomposition.status === "error" || decomposition.status === "offline") && (
          <div className="flex-col gap-xs" role="alert">
            <p className="font-sm text-secondary m-0">
              {decomposition.status === "offline"
                ? "You are offline. Character details need a connection."
                : "Could not load this character."}
            </p>
            <Button variant="secondary" size="md" onClick={decomposition.retry}>
              Try again
            </Button>
          </div>
        )}

        <div className="flex gap-sm">
          <Button
            variant="secondary"
            size="md"
            className="flex-1"
            loading={audio.isLoading}
            aria-busy={audio.isLoading || undefined}
            onClick={() => audio.play(glyph)}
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

        {/* Status is always rendered so the announcement is not inserted with its text. */}
        <p role="status" className="font-xs text-secondary text-center m-0">
          {audio.unavailable
            ? RUN_COPY.audioUnavailable
            : isSaved
              ? "Added to your review queue."
              : ""}
        </p>
        {noCard && (
          <p className="font-xs text-secondary text-center m-0">No card for this character yet</p>
        )}
        {save.state === "error" && (
          <p role="alert" className="font-xs text-center m-0">
            Could not save this character. Try again.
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
              <Link to={login_page}>Sign in to save this character</Link>
            </TextLink>
          </p>
        )}
        {needsSignIn && (
          <p className="font-xs text-secondary text-center m-0">
            <TextLink asChild>
              <Link to={login_page} state={{ from: location.pathname + location.search }}>
                Sign in to save this character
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
