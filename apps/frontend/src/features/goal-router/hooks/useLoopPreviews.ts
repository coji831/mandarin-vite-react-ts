/**
 * @file hooks/useLoopPreviews.ts
 * @description Preview-both-loops provider seam (Epic 30 Story 30-5 / M1).
 *
 * Epics 35/38 own the real loop preview providers (Story 30-6, M2). In M1 the
 * seam returns both previews as `null` — no network request, no fabricated
 * sample, no write — so the preview step renders its honest `EmptyState`.
 * Story 30-6 replaces this provider implementation without changing the step.
 */
export type LoopPreviewState = {
  isLoading: boolean;
  error: boolean;
  standardHsk: null;
  fastCasual: null;
  retry: () => void;
};

const noop = () => {};
const EMPTY_PREVIEW_STATE: LoopPreviewState = {
  isLoading: false,
  error: false,
  standardHsk: null,
  fastCasual: null,
  retry: noop,
};

/** Read-only preview seam. M1 has no providers yet — always both `null`. */
export function useLoopPreviews(): LoopPreviewState {
  return EMPTY_PREVIEW_STATE;
}
