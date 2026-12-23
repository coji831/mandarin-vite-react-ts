/**
 * @file features/tone-gate/components/ToneGateReferenceStep.tsx
 * @description Steps 1–2 of the tone-gate wizard: the initials/finals
 * reference and the four-tones-plus-neutral reference (Epic 31 Story 31-8;
 * design gate 2026-12-14). Composes registry components only — spine `Card`
 * carries each reference block (title, subtitle, supporting text) and `Badge`
 * labels the tone number.
 */
import { Card } from "@coji831/spine-react";
import { useHanzi } from "shared/hooks";
import {
  FINALS_TITLE,
  INITIALS_TITLE,
  PINYIN_FINALS,
  PINYIN_INITIALS,
  TONE_REFERENCES,
} from "../constants";

export type ToneGateReferenceStepProps = {
  variant: "initials" | "tones";
};

export function ToneGateReferenceStep({ variant }: ToneGateReferenceStepProps) {
  const { text } = useHanzi();

  if (variant === "initials") {
    return (
      <div className="flex-col gap-md">
        <Card
          title={INITIALS_TITLE}
          subtitle={`${PINYIN_INITIALS.length} initials`}
          supportingText={PINYIN_INITIALS.join(" ")}
        />
        <Card
          title={FINALS_TITLE}
          subtitle={`${PINYIN_FINALS.length} finals`}
          supportingText={PINYIN_FINALS.join(" ")}
        />
      </div>
    );
  }

  return (
    <div className="flex-col gap-md">
      {TONE_REFERENCES.map((tone) => (
        <Card
          key={tone.tone}
          title={`${tone.label} — ${tone.mark}`}
          subtitle={text(tone.example)}
          supportingText={tone.description}
          badge={tone.label}
        />
      ))}
    </div>
  );
}
