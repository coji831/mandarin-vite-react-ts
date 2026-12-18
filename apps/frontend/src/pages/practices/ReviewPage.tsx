/**
 * ReviewPage
 * Phase 1 Review — URL-driven router for picker vs session.
 *
 * URL states:
 *   /practices/review                         → shows ReviewPicker (Browse — the entry surface)
 *   /practices/review?type=T&filter=F         → shows ReviewView (Focus — the session)
 *   /practices/review?type=T                  → shows ReviewPicker with type pre-selected
 *   /practices/review?filter=F                → shows ReviewPicker (no type pre-selected)
 *
 * Epic 35 / Story 35-3 (D7): `T` is a canonical `SRS_ITEM_TYPES` queue value
 * (`pinyin-syllable`, `tone-syllable`, `radical`, `character-radical`,
 * `word`). Legacy aliases (`pinyin`, `tones`, `radicals`, `char-radical`)
 * are still accepted and normalize to the canonical value; an unknown value
 * degrades to "no preselect" (browse).
 *
 * Story 22.4 follow-up (Issue 4): `type` + `filter` read via useSearchParamState
 * (validated, URL-driven); starting a session PUSHES via withSearchParams so Back
 * exits the session.
 *
 * Rework (§4): the bug was structural — BOTH branches used to render inside
 * `PageShell archetype="detail"`, so choosing a deck happened in Focus chrome
 * with the rail collapsed. The picker is now the overview/Browse entry surface
 * (a real PageHeader, the corrected copy) and only the session is detail/Focus.
 * `pageChrome`'s session-query rule makes the CHROME agree with this shell.
 *
 * Epic 35 / Story 35-15 (AC9): the Standard HSK writing-subset copy renders on
 * the overview entry only when `phaseGate.track === "standard_hsk"`, directly
 * beneath the `PageHeader` description and before `ReviewPicker`.
 */
import { useNavigate } from "react-router-dom";
import { normalizeReviewItemType } from "@mandarin/shared-constants";
import {
  SEARCH_PARAMS,
  practices_page,
  practices_review,
  withSearchParams,
} from "shared/constants";
import { usePhaseGate, useSearchParamState } from "shared/hooks";
import { PageHeader, PageShell, PageStack } from "shared/components";
import { ReviewView, ReviewPicker, WRITING_SUBSET_COPY } from "../../features/review";
import type { ReviewSource } from "../../features/review";

export function ReviewPage() {
  const navigate = useNavigate();
  // Epic 35 / Story 35-15 (AC9): the writing-subset line renders on the
  // Standard HSK track only. Loading / null gate and guests (no track) → absent.
  const { phaseGate } = usePhaseGate();
  const showWritingSubsetCopy = phaseGate?.track === "standard_hsk";
  const [presetType] = useSearchParamState<string | null>(SEARCH_PARAMS.type, {
    defaultValue: null,
    // Canonical queue value; legacy aliases resolve, unknown values → null.
    parse: normalizeReviewItemType,
  });
  const [presetSource] = useSearchParamState<string | null>(SEARCH_PARAMS.filter, {
    defaultValue: null,
    parse: (raw) => (raw ? raw : null),
  });

  // Only auto-start when BOTH type and filter are explicitly provided
  const hasBothParams = presetType && presetSource;

  if (hasBothParams) {
    return (
      <PageShell archetype="detail">
        <PageStack size="default">
          <ReviewView
            onBack={() => navigate(practices_page)}
            presetType={presetType}
            presetSource={presetSource}
          />
        </PageStack>
      </PageShell>
    );
  }

  // Entry surface: choosing a deck is not a session yet, so it stays Browse.
  return (
    <PageShell archetype="overview">
      <PageStack size="default">
        <PageHeader
          title="Review"
          description="Type the answer, then rate yourself: Again / Good / Easy."
        />
        {showWritingSubsetCopy ? (
          <p className="font-sm text-secondary m-0">{WRITING_SUBSET_COPY}</p>
        ) : null}
        <ReviewPicker
          presetType={presetType}
          onStart={(source: ReviewSource, type: string) =>
            navigate(withSearchParams(practices_review, { type, filter: source }))
          }
        />
      </PageStack>
    </PageShell>
  );
}
