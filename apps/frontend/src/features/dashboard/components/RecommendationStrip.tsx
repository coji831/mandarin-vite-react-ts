/**
 * @file features/dashboard/components/RecommendationStrip.tsx
 * @description Browse "Next to read" strip (Epic 39 / Story 39-7, A32).
 *
 * Up to three recommended passages, each with its stated reason, on the Browse
 * dashboard only. The reader route never renders this strip, and guests never see it.
 *
 * - Data: `useRecommendations` (readers feature). Guest, empty and error all hide
 *   the section, with no empty or error copy.
 * - Card: spine `Card` with `href` to the reader route (`learn_readers/:passageId`).
 *   Its anchor is the title link, and the HSK level rides on the card's badge.
 *   Spine `Card` has no actions slot, so the dismiss control is composed beside it
 *   inside the same grid cell. Nothing interactive nests inside the anchor.
 * - Dismissal: `useRecommendationDismissStore` (localStorage, keyed by passageId).
 *   Focus after a dismissal moves to the dismiss button now at the same index, or
 *   to the previous card when the last one went; to the heading when none remain.
 * - Loading: three spine `Skeleton` cards in the PageGrid card home.
 */
import { useEffect, useMemo, useRef } from "react";
import { Card, Skeleton } from "@coji831/spine-react";
import { Button, PageGrid } from "shared/components";
import { learn_readers } from "shared/constants";
// Subpaths, not the readers barrel: `features/readers` re-exports ReadersPage (a
// route page), and the dashboard must not pull the reader route into its module graph.
import { RECOMMENDATION_LIMIT, useRecommendations } from "features/readers/hooks";
import { useRecommendationDismissStore } from "features/readers/stores";
import "./RecommendationStrip.css";
import { useHanzi } from "shared/hooks";

const HEADING_ID = "recommendation-strip-title";
const SKELETON_SLOTS = [0, 1, 2] as const;

/** The reader detail route for one passage (`/learn/readers/:passageId`). */
function readerPath(passageId: string): string {
  return `${learn_readers}/${encodeURIComponent(passageId)}`;
}

export function RecommendationStrip() {
  const { status, items } = useRecommendations();
  const { text } = useHanzi();
  const dismissedIds = useRecommendationDismissStore((state) => state.dismissedPassageIds);
  const dismiss = useRecommendationDismissStore((state) => state.dismiss);

  const visible = useMemo(
    () =>
      items.filter((item) => !dismissedIds.includes(item.passageId)).slice(0, RECOMMENDATION_LIMIT),
    [items, dismissedIds],
  );

  const headingRef = useRef<HTMLHeadingElement>(null);
  const cellRefs = useRef(new Map<string, HTMLDivElement>());
  /** Index of the dismissed card in the list as it was before the dismissal. */
  const pendingFocusIndex = useRef<number | null>(null);

  useEffect(() => {
    const index = pendingFocusIndex.current;
    if (index === null) return;
    pendingFocusIndex.current = null;

    const target = visible[Math.min(index, visible.length - 1)];
    if (!target) {
      headingRef.current?.focus();
      return;
    }
    cellRefs.current.get(target.passageId)?.querySelector<HTMLButtonElement>("button")?.focus();
  }, [visible]);

  if (status === "hidden") return null;

  const handleDismiss = (passageId: string) => {
    pendingFocusIndex.current = visible.findIndex((item) => item.passageId === passageId);
    dismiss(passageId);
  };

  const isLoading = status === "loading";

  return (
    <section aria-labelledby={HEADING_ID} aria-busy={isLoading} className="flex-col gap-sm">
      <h2
        id={HEADING_ID}
        ref={headingRef}
        tabIndex={-1}
        className="recommendation-strip__heading font-lg fw-600 text-primary m-0"
      >
        Next to read
      </h2>

      {isLoading ? (
        <PageGrid columns={3} aria-label="Loading suggestions">
          {SKELETON_SLOTS.map((slot) => (
            <div role="listitem" key={slot} className="flex min-w-0">
              <Skeleton variant="card" hidden />
            </div>
          ))}
        </PageGrid>
      ) : (
        visible.length > 0 && (
          <PageGrid columns={3} aria-label="Suggested passages">
            {visible.map((item) => (
              <div
                role="listitem"
                key={item.passageId}
                className="flex-col gap-xs min-w-0"
                ref={(element) => {
                  if (element) cellRefs.current.set(item.passageId, element);
                  else cellRefs.current.delete(item.passageId);
                }}
              >
                <Card
                  title={text(item.title)}
                  supportingText={text(item.reason)}
                  href={readerPath(item.passageId)}
                  badge={`HSK ${item.hskLevel}`}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Dismiss ${text(item.title)}`}
                  onClick={() => handleDismiss(item.passageId)}
                >
                  Dismiss
                </Button>
              </div>
            ))}
          </PageGrid>
        )
      )}
    </section>
  );
}
