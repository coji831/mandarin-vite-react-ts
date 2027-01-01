/**
 * @file hooks/usePictographGallery.ts
 * @description View switching (gallery / detail / mini-game) and the selected pictograph
 * for PictographGallery. Story 21.21: Pictograph Warmup.
 */

import { useState, useCallback } from "react";
import type { PictographData } from "../services/pictographGalleryService";

export type GalleryView = "gallery" | "detail" | "game";

export interface UsePictographGalleryResult {
  view: GalleryView;
  detail: { data: PictographData } | null;
  openDetail: (data: PictographData) => void;
  openGame: () => void;
  backToGallery: () => void;
}

export function usePictographGallery(): UsePictographGalleryResult {
  const [view, setView] = useState<GalleryView>("gallery");
  const [detail, setDetail] = useState<{ data: PictographData } | null>(null);

  const openDetail = useCallback((data: PictographData) => {
    setDetail({ data });
  }, []);

  const openGame = useCallback(() => {
    setView("game");
  }, []);

  const backToGallery = useCallback(() => {
    setView("gallery");
    setDetail(null);
  }, []);

  return { view, detail, openDetail, openGame, backToGallery };
}
