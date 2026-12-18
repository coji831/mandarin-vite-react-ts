/**
 * @file hooks/useLoopPreviews.ts
 * @description Preview-both-loops provider seam (Epic 30 Story 30-5; wired to
 * the real endpoint in Epic 35 / Story 35-14, D3).
 *
 * Reads `GET /v1/goal-router/preview` through the goal-router service (never
 * `apiClient` directly). The hook is read-only: it issues no decision POST and
 * writes no storage. A provider slot the server reports as `null` stays `null`
 * — the step renders an honest `Empty`, never a fabricated sample.
 *
 * The source is injectable so tests and Storybook-like consumers can supply a
 * fixture provider (the real backend returns `fastCasual: null` until the
 * Epic 38 adapter). The default source is the real service fetch; nothing is
 * called at module import — the request starts from the mount effect.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { LoopPreview, LoopPreviewResponse } from "@mandarin/shared-types";
import { fetchLoopPreviews } from "../services/goalRouterService";

/** Injectable preview source: resolves the server `LoopPreviewResponse`. */
export type LoopPreviewSource = () => Promise<LoopPreviewResponse>;

export type LoopPreviewState = {
  isLoading: boolean;
  error: boolean;
  standardHsk: LoopPreview | null;
  fastCasual: LoopPreview | null;
  retry: () => void;
};

type LoopPreviewSnapshot = {
  isLoading: boolean;
  error: boolean;
  standardHsk: LoopPreview | null;
  fastCasual: LoopPreview | null;
};

const LOADING_SNAPSHOT: LoopPreviewSnapshot = {
  isLoading: true,
  error: false,
  standardHsk: null,
  fastCasual: null,
};

/** Load both loop previews. `source` defaults to the real endpoint fetch. */
export function useLoopPreviews(source: LoopPreviewSource = fetchLoopPreviews): LoopPreviewState {
  // Keep the latest injectable source without refetching when a caller passes
  // a fresh closure each render; `retry()` is the explicit reload trigger.
  const sourceRef = useRef(source);
  sourceRef.current = source;

  const [reloadCount, setReloadCount] = useState(0);
  const [snapshot, setSnapshot] = useState<LoopPreviewSnapshot>(LOADING_SNAPSHOT);

  const retry = useCallback(() => setReloadCount((count) => count + 1), []);

  useEffect(() => {
    let cancelled = false;
    setSnapshot((previous) => (previous.isLoading ? previous : LOADING_SNAPSHOT));

    sourceRef
      .current()
      .then((response) => {
        if (cancelled) return;
        setSnapshot({
          isLoading: false,
          error: false,
          standardHsk: response.standardHsk,
          fastCasual: response.fastCasual,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setSnapshot({
          isLoading: false,
          error: true,
          standardHsk: null,
          fastCasual: null,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [reloadCount]);

  return { ...snapshot, retry };
}
