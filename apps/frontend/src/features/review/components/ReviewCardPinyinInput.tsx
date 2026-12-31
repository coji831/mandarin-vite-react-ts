/**
 * @file ReviewCardPinyinInput.tsx
 * @description Step 1 review card — character + meaning exposure, audio button, pinyin input
 *
 * Inner helper component extracted from ReviewCard.
 * The pinyin value, Enter/Submit handling and focus live in `useReviewCardPinyinInput`.
 */

import React from "react";
import type { ReviewItem } from "../types";
import { openHub } from "shared/store";
import { Box, Input } from "@coji831/spine-react";
import { Button } from "shared/components";
import { useHanzi } from "shared/hooks";
import { useReviewCardPinyinInput } from "../hooks/useReviewCardPinyinInput";
import "./ReviewCard.css";

type ReviewCardPinyinInputProps = {
  item: ReviewItem;
  onSubmitPinyin: (pinyin: string) => void;
  onPlayAudio: (text: string) => void;
  showMeaning?: boolean;
};

function ReviewCardPinyinInputComponent({
  item,
  onSubmitPinyin,
  onPlayAudio,
  showMeaning = true,
}: ReviewCardPinyinInputProps) {
  const { localPinyin, setLocalPinyin, inputRef, handleEnter, handleSubmit } =
    useReviewCardPinyinInput(item.itemId, onSubmitPinyin);
  const displayChar = item.character ?? item.front;
  const { text, radical, lang } = useHanzi();
  const shownChar = (item.itemType === "radical" ? radical : text)(displayChar);
  // Short, unambiguous placeholders: the input is narrow (max-w-320 next to a
  // Submit button) and the old "Type pinyin without tone..." was clipped by the
  // input's letter-spacing (rework-proposal §4).
  const inputPlaceholder = item.itemType === "radical" ? "Type meaning…" : "Type pinyin…";

  const handleOpenHub = () => {
    openHub({
      entityType: "character",
      entityId: displayChar,
      label: item.plainPinyin ?? item.pinyinPlain ?? item.front,
    });
  };

  return (
    <Box variant="dark" padding="md" className="review-card flex-col w-full">
      <div className="review-card__side flex-col-center gap-md p-xl w-full">
        {/* Character + Meaning for exposure. The glyph is the session's <h1>
            (rework-proposal §4) — the heading wrapper inherits the glyph scale
            so the semantic level and the visual hierarchy agree. */}
        <div className="review-card__character-display flex-col-center gap-md">
          <h1 className="review-card__character-heading m-0">
            <button
              type="button"
              className="review-card__character review-card__character-btn font-5xl lh-1 text-primary fw-700"
              onClick={handleOpenHub}
              aria-label={`View details for ${shownChar}`}
            >
              {lang ? <span lang={lang}>{shownChar}</span> : shownChar}
            </button>
          </h1>
          {item.meaning && showMeaning !== false && (
            <span className="review-card__meaning text-secondary fw-500 font-lg text-center">
              ({item.meaning})
            </span>
          )}
        </div>

        {/* Audio + Pinyin input */}
        <div className="flex-col-center gap-md w-full">
          <Button
            variant="circle"
            className="review-card__audio-btn bg-surface-dark"
            onClick={() => onPlayAudio(displayChar)}
            aria-label="Play audio"
          >
            {"\uD83D\uDD0A"}
          </Button>

          <div className="review-card__pinyin-row flex-center gap-sm w-full max-w-320">
            <Input
              ref={inputRef}
              className="review-card__pinyin-input text-center bg-surface-dark-alt"
              placeholder={inputPlaceholder}
              value={localPinyin}
              onChange={(e) => setLocalPinyin(e.target.value)}
              onKeyDown={handleEnter}
              autoFocus
            />
            <Button
              variant="primary"
              size="md"
              onClick={handleSubmit}
              disabled={!localPinyin.trim()}
            >
              Submit
            </Button>
          </div>
        </div>
      </div>
    </Box>
  );
}

export const ReviewCardPinyinInput = React.memo(ReviewCardPinyinInputComponent);
