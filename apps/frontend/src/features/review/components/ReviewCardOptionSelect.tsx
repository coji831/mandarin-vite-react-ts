/**
 * ReviewCardOptionSelect.tsx
 * Review card with multiple-choice option buttons.
 * Used by RadicalMeaningReviewStrategy — shows glyph + meaning options.
 */
import React from "react";
import type { ReviewItem } from "../types";
import { openHub } from "shared/store";
import { Box } from "@coji831/spine-react";
import { Button, Icon } from "shared/components";
import { useHanzi } from "shared/hooks";
import "./ReviewCard.css";

type ReviewCardOptionSelectProps = {
  item: ReviewItem;
  onSelectOption: (optionId: string) => void;
  onPlayAudio: (text: string) => void;
};

function ReviewCardOptionSelectComponent({
  item,
  onSelectOption,
  onPlayAudio,
}: ReviewCardOptionSelectProps) {
  const displayChar = item.character ?? item.front;
  const { text, radical, lang } = useHanzi();
  const shownChar = (item.itemType === "radical" ? radical : text)(displayChar);
  const options = item.options ?? [];

  return (
    <Box variant="dark" padding="md" className="review-card flex-col w-full">
      <div className="review-card__side flex-col-center gap-md p-xl w-full">
        {/* Character / Glyph display — the session's <h1> (rework-proposal §4) */}
        <div className="review-card__character-display flex-col-center gap-md">
          <h1 className="review-card__character-heading m-0">
            <button
              type="button"
              className="review-card__character review-card__character-btn font-5xl lh-1 text-primary fw-700"
              onClick={() =>
                openHub({
                  entityType: "character",
                  entityId: displayChar,
                  label: item.plainPinyin ?? item.pinyinPlain ?? item.front,
                })
              }
              aria-label={`View details for ${shownChar}`}
            >
              {lang ? <span lang={lang}>{shownChar}</span> : shownChar}
            </button>
          </h1>
        </div>

        {/* Audio button */}
        <Button
          variant="circle"
          size="sm"
          className="review-card__audio-btn"
          onClick={() => onPlayAudio(displayChar)}
          aria-label="Play audio"
        >
          <Icon name="audio" size={16} aria-hidden />
        </Button>

        {/* Option buttons */}
        <p className="font-sm text-secondary m-0">What does this radical mean?</p>
        <div className="flex flex-wrap gap-sm w-full ">
          {options.map((opt) => (
            <Button
              key={opt.id}
              variant="secondary"
              size="sm"
              onClick={() => onSelectOption(opt.id)}
            >
              {opt.meaning}
            </Button>
          ))}
        </div>
      </div>
    </Box>
  );
}

export const ReviewCardOptionSelect = React.memo(ReviewCardOptionSelectComponent);
