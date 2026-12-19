/**
 * @file hooks/useRecommendations.ts
 * @description Browse "Next to read" data (Epic 39 / Story 39-7).
 *
 * Joins `GET /v1/readers/recommendations` (ids and reasons) with the passage list
 * (titles and HSK level), because the recommendation payload carries no title.
 * The result is mode-independent: it does not read the reader's render mode.
 *
 * Status:
 *   - `loading`   — auth or either request is in flight;
 *   - `populated` — at least one recommendation resolved to a known passage;
 *   - `hidden`    — guest, empty, or any failure. The strip is absent, with no
 *                   empty copy and no error copy, so the dashboard is unaffected.
 *
 * Both requests go through services (`recommendationService`, `passageService`);
 * this hook never calls `apiClient`.
 */
import { useEffect, useState } from "react";
import { useAuth } from "features/auth";
import { fetchPassages } from "../services/passageService";
import { fetchRecommendations } from "../services/recommendationService";

/**
 * Most suggestions the strip shows. Mirrors the backend source of truth,
 * `RECOMMENDATION_LIMIT` in apps/backend/src/modules/readers/services/recommendations.ts
 * (the endpoint caps at that number). Keep the two equal by hand.
 */
export const RECOMMENDATION_LIMIT = 3;

export type RecommendationStatus = "loading" | "populated" | "hidden";

/** One strip card: the recommendation joined with its passage. */
export type RecommendationItem = {
  passageId: string;
  title: string;
  hskLevel: number;
  reason: string;
};

export type UseRecommendationsResult = {
  status: RecommendationStatus;
  items: RecommendationItem[];
};

const LOADING: UseRecommendationsResult = { status: "loading", items: [] };
const HIDDEN: UseRecommendationsResult = { status: "hidden", items: [] };

export function useRecommendations(): UseRecommendationsResult {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [result, setResult] = useState<UseRecommendationsResult>(LOADING);

  useEffect(() => {
    // Guests never issue the request: the strip is hidden as soon as identity is known.
    if (authLoading) {
      setResult(LOADING);
      return;
    }
    if (!isAuthenticated) {
      setResult(HIDDEN);
      return;
    }

    let cancelled = false;
    setResult(LOADING);

    Promise.all([fetchRecommendations(), fetchPassages()])
      .then(([recommendations, passages]) => {
        if (cancelled) return;
        const passagesById = new Map(passages.map((passage) => [passage.id, passage]));
        const items = recommendations.flatMap((recommendation) => {
          const passage = passagesById.get(recommendation.passageId);
          return passage
            ? [
                {
                  passageId: passage.id,
                  title: passage.title,
                  hskLevel: passage.hskLevel,
                  reason: recommendation.reason,
                },
              ]
            : [];
        });
        const capped = items.slice(0, RECOMMENDATION_LIMIT);
        setResult(capped.length > 0 ? { status: "populated", items: capped } : HIDDEN);
      })
      .catch(() => {
        // Error hides the section; the dashboard still renders.
        if (!cancelled) setResult(HIDDEN);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated]);

  return result;
}
