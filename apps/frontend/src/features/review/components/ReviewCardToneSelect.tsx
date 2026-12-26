/**
 * @file ReviewCardToneSelect.tsx
 * @description Tone selection review card — character + meaning + tone buttons
 * This is the first (and only input) step for tone-syllable items.
 *
 * Shows 5 tone buttons (1st/2nd/3rd/4th/neutral) for the user to select from.
 */

import React from "react";
import type { ReviewItem } from "../types";
import { TONE_BUTTONS_BASE } from "shared/constants";
import { openHub } from "shared/store";
import { Box, RadioGroup } from "@coji831/spine-react";
import { Button } from "shared/components";
import type { RadioOption } from "@coji831/spine-react";
import type { ButtonVariant } from "shared/components";
import { useHanzi } from "shared/hooks";
import "./ReviewCard.css";

const TONE_BUTTONS = TONE_BUTTONS_BASE.map((btn) => ({
  ...btn,
  example: ["mā", "má", "mǎ", "mà", "ma"][btn.tone === 0 ? 4 : btn.tone - 1],
}));

type ReviewCardToneSelectProps = {
  item: ReviewItem;
  onSelectTone: (tone: number) => void;
  onPlayAudio: (text: string) => void;
  showMeaning?: boolean;
};

function ReviewCardToneSelectComponent({
  item,
  onSelectTone,
  onPlayAudio,
  showMeaning = true,
}: ReviewCardToneSelectProps) {
  const displayChar = item.character ?? item.front;
  const { text, radical, lang } = useHanzi();
  const shownChar = (item.itemType === "radical" ? radical : text)(displayChar);

  const toneOptions: RadioOption[] = TONE_BUTTONS_BASE.map((btn) => ({
    value: String(btn.tone),
    label: `${btn.mark}${btn.label}`,
  }));

  return (
    <Box variant="dark" padding="md" className="review-card flex-col w-full">
      <div className="review-card__side flex-col-center gap-md p-xl w-full">
        <div className="review-card__character-display flex-col-center gap-sm">
          {/* The glyph is the session's <h1> (rework-proposal §4). */}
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
          {/* A tone card's meaning is the pitch description, which is the answer. */}
          {item.meaning && showMeaning !== false && item.itemType !== "tone-syllable" && (
            <span className="review-card__meaning text-secondary fw-500 font-md">
              ({item.meaning})
            </span>
          )}
        </div>

        <div className="flex-center gap-md">
          <Button
            variant="circle"
            className="review-card__audio-btn"
            onClick={() => onPlayAudio(displayChar)}
            aria-label="Play audio"
          >
            {"\uD83D\uDD0A"}
          </Button>
        </div>

        <label className="font-sm fw-500"> Select the correct tone:</label>
        <div className="flex-center gap-sm">
          {TONE_BUTTONS.map((btn) => {
            const toneKey = btn.tone === 0 ? 5 : btn.tone;
            return (
              <Button
                key={btn.tone}
                variant={`tone-${toneKey}` as ButtonVariant}
                size="sm"
                className="hover-lift flex-col"
                onClick={() => onSelectTone(btn.tone)}
              >
                <span className="font-lg fw-700 lh-1">
                  {btn.mark}
                  {btn.label}
                </span>
                <span className=" font-sm op-80">{btn.example}</span>
              </Button>
            );
          })}
        </div>
      </div>
    </Box>
  );
}

export const ReviewCardToneSelect = React.memo(ReviewCardToneSelectComponent);
