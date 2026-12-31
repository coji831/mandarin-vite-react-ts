/**
 * IMEQuestionView.tsx
 * IME Simulator Quiz — IME-specific question display
 *
 * Shows meaning clue + IME text input for character typing.
 * Story 21.18: Added phonetic hint display and radical hint toggle.
 * State, hint fetches and live candidates live in `useIMEQuestionView`.
 */
import { Input, Box, Chip } from "@coji831/spine-react";
import { Button } from "shared/components";
import { useIMEQuestionView } from "../../hooks/useIMEQuestionView";
import "./IMEQuestionView.css";

export function IMEQuestionView() {
  const {
    question,
    text,
    radical,
    lang,
    hintsRemaining,
    showRadicalHint,
    currentPhoneticHint,
    radicalLoading,
    radicalHintData,
    inputRef,
    inputValue,
    setInputValue,
    handleKeyDown,
    handleSubmit,
    handleRadicalHint,
    handleCandidateSelect,
    candidates,
    candidatesLoading,
    candidatesError,
  } = useIMEQuestionView();

  if (!question) {
    return (
      <Box variant="dark" padding="md">
        No question available
      </Box>
    );
  }

  return (
    <div className="ime-quiz-question mx-auto flex-col gap-xl">
      {/* Clue — meaning only */}
      <Box
        variant="surface"
        padding="xl"
        className="ime-quiz-question__clue radius-lg flex-col gap-md text-center"
      >
        <p className="ime-quiz-question__clue-label font-xs text-muted text-uppercase m-0 tracking-wide">
          Meaning
        </p>
        <p className="font-3xl fw-700 text-accent lh-tight">{question.meaning ?? "—"}</p>
      </Box>

      {/* IME Input */}
      <Box
        variant="elevated"
        padding="md"
        className="ime-quiz-question__input-area outline-none flex-col gap-md text-primary font-4xl w-full text-center"
      >
        <Input
          ref={inputRef}
          className="ime-quiz-question__input focus-ring"
          lang={lang ?? "zh"}
          inputMode="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type character here..."
          autoComplete="off"
        />
        <p className="ime-quiz-question__steps font-sm text-muted text-center lh-normal m-0">
          ① Type the pinyin using your IME keyboard
          <br />② Select the correct character from IME candidates
        </p>
      </Box>

      {/* Live IME candidates (VisFix W6a) — appear as the user types pinyin */}
      {candidates.length > 0 && (
        <div
          className="ime-quiz-question__candidates w-full flex flex-wrap gap-sm"
          aria-label="IME candidates"
        >
          {candidates.map((c) => (
            <Chip
              key={c.glyph}
              interactive
              variant="surface"
              size="md"
              onClick={() => handleCandidateSelect(c)}
              ariaLabel={`${text(c.glyph)} — ${c.pinyin}${c.meaning ? ` — ${c.meaning}` : ""}`}
              title={`${text(c.glyph)} (${c.pinyin})${c.meaning ? ` — ${c.meaning}` : ""}`}
              className="h-auto py-sm radius-md flex-col items-center bg-surface-light-5"
            >
              <span lang={lang} className="font-lg text-primary lh-1">
                {text(c.glyph)}
              </span>
              <span className="font-xs text-primary-light font-italic lh-1">{c.pinyin}</span>
              {c.meaning && <span className="font-xs text-muted lh-1">{c.meaning}</span>}
            </Chip>
          ))}
        </div>
      )}

      {candidatesLoading && candidates.length === 0 && (
        <p className="ime-quiz-question__candidates-status font-sm text-muted text-center m-0">
          Loading candidates...
        </p>
      )}

      {!candidatesLoading && candidatesError && candidates.length === 0 && (
        <p className="ime-quiz-question__candidates-status font-sm text-muted text-center m-0">
          {candidatesError}
        </p>
      )}

      <Button
        variant="primary"
        className="ime-quiz-question__submit w-full"
        onClick={handleSubmit}
        disabled={!inputValue.trim()}
      >
        Submit Answer
      </Button>

      {/* ─── Hint system (Story 21.18) ──────────────────────────── */}

      {/* Phonetic hint from previous wrong answer */}
      {currentPhoneticHint && (
        <Box variant="dark" padding="sm" className="ime-quiz-question__phonetic-hint w-full">
          {currentPhoneticHint.data ? (
            <p className="font-sm text-secondary m-0 lh-normal">
              <strong>Hint:</strong> This character contains phonetic component{" "}
              <strong lang={lang}>{radical(currentPhoneticHint.data.glyph)}</strong> (pinyin:{" "}
              <strong>{currentPhoneticHint.data.pinyin}</strong>, meaning:{" "}
              <strong>{currentPhoneticHint.data.meaning}</strong>). Try to connect the sound!
            </p>
          ) : (
            <p className="font-sm text-secondary m-0 lh-normal">
              <strong>Hint:</strong> This character doesn&apos;t have a phonetic component — try
              memorizing it by its visual structure.
            </p>
          )}
        </Box>
      )}

      {/* Hint pool indicator + radical hint toggle */}
      <div className="ime-quiz-question__hint-toggle flex-between w-full gap-md">
        <span className="font-sm text-muted">
          x{hintsRemaining} hint{hintsRemaining !== 1 ? "s" : ""} remaining
        </span>

        {hintsRemaining > 0 && !showRadicalHint && (
          <button
            className="ime-quiz-question__radical-hint-btn font-sm text-accent bg-transparent ime-quiz-hint-toggle p-0"
            onClick={handleRadicalHint}
            type="button"
            aria-label="Show radical hint (consumes one hint, -5% penalty)"
          >
            Show radical hint
          </button>
        )}
      </div>

      {/* Radical hint content */}
      {showRadicalHint && (
        <Box
          variant="dark"
          padding="sm"
          className="ime-quiz-question__radical-hint w-full flex-col gap-xs"
        >
          {radicalLoading ? (
            <p className="font-sm text-muted m-0">Loading radical hint...</p>
          ) : (
            <>
              {radicalHintData ? (
                <p className="font-sm text-secondary m-0 lh-normal">
                  <strong>Radical:</strong>{" "}
                  <span lang={lang}>{radical(radicalHintData.glyph)}</span> —{" "}
                  {radicalHintData.meaning}
                </p>
              ) : (
                <p className="font-sm text-muted m-0">
                  No radical data available for this character.
                </p>
              )}
              <span className="text-warning font-xs ime-quiz-penalty-label">
                (-5% penalty applied)
              </span>
            </>
          )}
        </Box>
      )}
    </div>
  );
}
