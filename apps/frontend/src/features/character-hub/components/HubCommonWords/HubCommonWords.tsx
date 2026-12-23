/**
 * @file HubCommonWords.tsx
 * @description Character Detail Hub — South zone: common word chips
 *
 * Displays clickable word chips for common compound words containing this character.
 * Each chip navigates to word detail (future feature).
 * Supports loading skeleton state.
 * Fetches detail data independently via useCharacterDetail hook.
 */

import { Skeleton } from "@coji831/spine-react";
import { Button } from "shared/components";
import { useCharacterDetail } from "../../hooks";
import { useHanzi } from "shared/hooks";

export type HubCommonWordsProps = {
  commonWords?: string[];
  loading?: boolean;
  glyph?: string;
};

export function HubCommonWords({
  commonWords: propWords,
  loading: propLoading,
  glyph,
}: HubCommonWordsProps) {
  const { data } = useCharacterDetail(glyph ?? "");
  const { text, lang } = useHanzi();

  // Use prop data if provided (Storybook), otherwise self-fetched data
  const commonWords = propWords ?? data?.commonWords ?? null;
  const loading = propLoading ?? (!propWords && glyph && !data);

  if (loading) {
    return (
      <div className="w-full items-center flex-col gap-sm" role="status" aria-label="Loading words">
        <div className="flex flex-wrap gap-xs">
          <Skeleton variant="custom" className="hub-word-skeleton radius-pill" aria-hidden="true" />
          <Skeleton variant="custom" className="hub-word-skeleton radius-pill" aria-hidden="true" />
          <Skeleton variant="custom" className="hub-word-skeleton radius-pill" aria-hidden="true" />
        </div>
      </div>
    );
  }

  if (!commonWords || commonWords.length === 0) return null;

  return (
    <div className="w-full items-center flex-col gap-sm">
      <div className="flex flex-wrap gap-xs">
        {commonWords.map((word) => (
          <Button
            key={word}
            variant="tag"
            size="sm"
            className="hub-word-chip font-sm"
            title={`View details for ${text(word)}`}
            aria-label={`View word: ${text(word)}`}
          >
            {lang ? <span lang={lang}>{text(word)}</span> : text(word)}
          </Button>
        ))}
      </div>
    </div>
  );
}
