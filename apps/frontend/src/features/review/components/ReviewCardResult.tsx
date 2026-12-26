/**
 * @file ReviewCardResult.tsx
 * @description Step 3 review card — character + meaning + correct answer + rating
 * Shows correctness feedback using the active review strategy's feedback label.
 */

import React from "react";
import { Box } from "@coji831/spine-react";
import { Button, Icon } from "shared/components";
import { openHub } from "shared/store";
import { getReviewStrategy } from "../engine/strategies";
import { TONE_BUTTONS_BASE } from "shared/constants";
import type { Rating, ReviewItem } from "../types";
import { useHanzi } from "shared/hooks";
import "./ReviewCard.css";

type ReviewCardResultProps = {
  item: ReviewItem;
  pinyinCorrect: boolean;
  toneCorrect: boolean;
  onRate: (rating: Rating) => void;
  /** Offline in the audio-first session: ratings are not queued, so the controls are off. */
  ratingsDisabled?: boolean;
};

const RATINGS: { value: Rating; label: string; desc: string }[] = [
  { value: "again", label: "Again", desc: "Reset 1d" },
  { value: "good", label: "Good", desc: "\u00D72" },
  { value: "easy", label: "Easy", desc: "\u00D73" },
];

function ReviewCardResultComponent({
  item,
  pinyinCorrect,
  toneCorrect,
  onRate,
  ratingsDisabled = false,
}: ReviewCardResultProps) {
  const displayChar = item.character ?? item.front;
  const { text, radical, lang } = useHanzi();
  const shownChar = (item.itemType === "radical" ? radical : text)(displayChar);
  // Display the plain (digitless) pinyin when available — item.front may carry
  // a trailing tone digit ("ba1") that reads as noise in the answer line.
  const correctPinyin = item.plainPinyin ?? item.pinyinPlain ?? item.front;
  const isToneItem = getReviewStrategy(item.itemType)?.initialStep === "tone";
  const correctTone = isToneItem
    ? TONE_BUTTONS_BASE.find((btn) => btn.tone === item.correctTone)
    : undefined;

  return (
    <Box variant="dark" padding="md" className="review-card flex-col w-full">
      <div className="review-card__side flex-col-center gap-md p-xl w-full">
        <div className="review-card__character-display flex-col-center gap-sm">
          {/* The glyph stays the session's <h1> through the rating step
              (rework-proposal §4) — the answer and the rating are about it. */}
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
          {item.meaning && (
            <span className="review-card__meaning text-secondary fw-500 font-md">
              ({item.meaning})
            </span>
          )}
          <span className="review-card__full-answer fw-600 font-2xl text-center">
            {correctPinyin}
          </span>
        </div>

        {/* Per-step correctness — uses the active review strategy's feedback label */}
        <div className="review-card__feedback flex-col gap-sm w-full p-md">
          {(() => {
            const strategy = getReviewStrategy(item.itemType);
            const label = strategy?.feedbackLabel ?? "Answer";
            const isCorrect = strategy?.initialStep === "tone" ? toneCorrect : pinyinCorrect;
            return (
              <div className="flex-between">
                <span className="text-secondary">{label}:</span>
                <span className={isCorrect ? "text-success fw-600" : "text-error fw-600"}>
                  {isCorrect ? (
                    <>
                      <Icon name="check" size={16} aria-hidden /> Correct
                    </>
                  ) : (
                    <>
                      <Icon name="cross" size={16} aria-hidden /> Incorrect
                    </>
                  )}
                </span>
              </div>
            );
          })()}
        </div>

        {correctTone && !toneCorrect ? (
          <p className="text-primary fw-600 m-0">
            {correctTone.tone === 0
              ? "The answer is the neutral tone."
              : `The answer is the ${correctTone.label} tone (${correctTone.mark}).`}
          </p>
        ) : null}

        {/* Rating buttons */}
        <div className="flex-col-center gap-md w-full">
          <label className="text-secondary fw-500 font-sm">How well did you know it?</label>
          <div className="review-card__ratings flex-center gap-sm flex-wrap">
            {RATINGS.map((r) => (
              <Button
                key={r.value}
                variant={
                  r.value === "again"
                    ? "rating-again"
                    : r.value === "good"
                      ? "rating-good"
                      : "rating-easy"
                }
                data-rating={r.value}
                className="review-card__rating-btn flex-col flex-1 gap-xs"
                disabled={ratingsDisabled}
                onClick={() => onRate(r.value)}
              >
                <span className="font-lg">{r.label}</span>
                <span className="font-sm fw-400 op-80">{r.desc}</span>
              </Button>
            ))}
          </div>
        </div>
      </div>
    </Box>
  );
}

export const ReviewCardResult = React.memo(ReviewCardResultComponent);
