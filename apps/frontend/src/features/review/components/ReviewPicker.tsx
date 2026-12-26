/**
 * ReviewPicker.tsx
 * Phase 1 Review — Content type and source selector.
 *
 * Epic 35 / Story 35-3 (D7): the picker emits CANONICAL `SRS_ITEM_TYPES`
 * queue values (`pinyin-syllable`, `tone-syllable`, `radical`,
 * `character-radical`) so the `?type=` URL matches the backend queue names.
 * Labels and copy are unchanged; legacy aliases (`pinyin`, `tones`,
 * `radicals`, `char-radical`) still resolve on deep-link parsing and
 * server-side.
 */
import React from "react";
import type { ReviewSource } from "../types";
import { useReviewSources } from "../hooks/useReviewSources";
import { RadioGroup, Spinner, Alert } from "@coji831/spine-react";
import { Button, Icon } from "shared/components";
import type { IconName } from "shared/components";
import "./ReviewPicker.css";

/** The four review-lane queue types — canonical `SRS_ITEM_TYPES` members. */
type ReviewLaneType = "pinyin-syllable" | "tone-syllable" | "radical" | "character-radical";

type ContentTypeOption = {
  type: ReviewLaneType;
  label: string;
  /** Only sanctioned `Icon` names — emoji is not an icon (ADR-010 / Q8). */
  icon: IconName;
  description: string;
};

const CONTENT_TYPES: ContentTypeOption[] = [
  {
    type: "pinyin-syllable",
    label: "Pinyin",
    icon: "letters",
    description: "Initials, finals, and combinations",
  },
  {
    type: "tone-syllable",
    label: "Tones",
    icon: "audio",
    description: "Tone identification, pairs, and rules",
  },
  {
    type: "radical",
    label: "Radicals",
    icon: "radicals",
    description: "Kangxi radicals",
  },
  {
    type: "character-radical",
    label: "Char→Radical",
    icon: "search",
    description: "Character radical decomposition",
  },
];

const SOURCES: { value: ReviewSource; label: string; description: string }[] = [
  { value: "due", label: "Due for review", description: "Items scheduled for review today" },
  {
    value: "recent",
    label: "Recently studied",
    description: "Items reviewed in the last 7 days",
  },
  { value: "all", label: "All Foundations", description: "All Phase 1 content" },
];

type ReviewPickerProps = {
  onStart: (source: ReviewSource, type: string) => void;
  presetType?: string | null;
};

function ReviewPickerComponent({ onStart, presetType }: ReviewPickerProps) {
  const {
    sourceCounts,
    checking,
    checkFailed,
    selectedType,
    setSelectedType,
    selectedSource,
    setSelectedSource,
  } = useReviewSources(presetType ?? undefined);

  return (
    <div className="review-picker flex-col gap-xl mx-auto">
      {/* Step 1: Content Type */}
      <div className="flex-col gap-md">
        <label className="review-picker__step-label text-secondary fw-600 font-md">
          Step 1: What do you want to review?
        </label>
        <div className="review-picker__cards grid gap-sm">
          {CONTENT_TYPES.map((ct) => {
            const isSelected = selectedType === ct.type;
            return (
              <Button
                key={ct.type}
                variant={isSelected ? "control-active" : "control"}
                className={`review-picker__card w-full flex-col ${isSelected ? "bg-primary-bg" : ""}`}
                onClick={() => setSelectedType(ct.type)}
                aria-pressed={isSelected}
              >
                <span className="review-picker__card-icon flex-center" aria-hidden="true">
                  <Icon name={ct.icon} size={24} />
                </span>
                <span className="review-picker__card-label fw-700 font-md">{ct.label}</span>
                <span className="review-picker__card-desc text-secondary font-sm">
                  {ct.description}
                </span>
                <span className="review-picker__card-count text-secondary font-sm">All items</span>
              </Button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Source */}
      <div className="flex-col gap-md review-picker__source-section">
        <label className="review-picker__step-label text-secondary fw-600 font-md">
          Step 2: Source (optional)
        </label>
        {checkFailed && !checking ? (
          <Alert tone="warn" title="Could not check what is due">
            The server did not answer. Due and recent may be missing below.
          </Alert>
        ) : null}
        {checking ? (
          <div className="flex-center gap-sm text-tertiary font-sm p-sm">
            <Spinner size="xs" /> Checking available sources...
          </div>
        ) : (
          <RadioGroup
            name="source"
            options={SOURCES.map((s) => ({
              value: s.value,
              label: s.label,
              disabled: (() => {
                const count = sourceCounts[s.value as keyof typeof sourceCounts];
                return count !== -1 && count <= 0;
              })(),
            }))}
            value={selectedSource}
            onChange={(value) => setSelectedSource(value as ReviewSource)}
            layout="vertical"
          />
        )}
      </div>

      <Button
        variant="primary"
        size="lg"
        className={`review-picker__start-btn ${checking ? "op-60" : ""}`}
        onClick={() => onStart(selectedSource, selectedType)}
        disabled={checking}
      >
        {checking ? "Checking sources..." : "Start Review"}
      </Button>
    </div>
  );
}

export const ReviewPicker = React.memo(ReviewPickerComponent);
