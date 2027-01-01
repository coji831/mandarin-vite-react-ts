/**
 * @file components/PictographGallery.tsx
 * @description Pictograph Gallery tab component — displays pictographs with MnemonicCard
 * Story 21.21: Pictograph Warmup (Gallery + Mini-game)
 *
 * Reuses MnemonicCard with classification="pictograph" (from Story 21.20).
 * Displays hardcoded pictograph data from pictographGalleryService.
 * Oracle bone evolution images are a future enhancement (ancientFormUrl prop is ready).
 * View switching lives in `usePictographGallery`.
 */

import { Button, Icon, MnemonicCard, ClassificationBadge } from "shared/components";
import { PICTOGRAPH_SET } from "../services/pictographGalleryService";
import { PictographMatchGame } from "./PictographMatchGame";
import { usePictographGallery } from "../hooks/usePictographGallery";
import "./PictographGallery.css";
import { useHanzi } from "shared/hooks";

export function PictographGallery() {
  const { view, detail, openDetail, openGame, backToGallery } = usePictographGallery();
  const { text } = useHanzi();

  // ─── Gallery View ────────────────────────────────────────────────────

  if (view === "gallery") {
    if (PICTOGRAPH_SET.length === 0) {
      return (
        <div className="pictograph-gallery">
          <div className="pictograph-gallery__empty">
            <div className="pictograph-gallery__empty-icon text-tertiary">
              <Icon name="image" size={24} aria-hidden />
            </div>
            <p>No pictographs available yet. Check back soon!</p>
          </div>
        </div>
      );
    }

    return (
      <div className="pictograph-gallery">
        <div className="pictograph-gallery__header">
          <h2 className="pictograph-gallery__title flex-align-center gap-xs">
            <Icon name="image" size={24} aria-hidden />
            Pictograph Gallery
          </h2>
          <p className="pictograph-gallery__subtitle">
            Discover the ancient origins of Chinese characters — tap any card to learn more
          </p>
        </div>

        <div className="pictograph-gallery__grid">
          {PICTOGRAPH_SET.map((pictograph) => (
            <div
              key={pictograph.glyph}
              className="pictograph-gallery__card hover-lift-sm"
              onClick={() => openDetail(pictograph)}
              role="button"
              tabIndex={0}
              aria-label={`View details for ${text(pictograph.glyph)} (${pictograph.meaning})`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openDetail(pictograph);
                }
              }}
            >
              <MnemonicCard
                character={pictograph.glyph}
                classification="pictograph"
                radicalIds={[]}
                story={pictograph.etymology}
                isEdited={false}
              />
            </div>
          ))}
        </div>

        <div className="flex-center mt-md">
          <Button onClick={openGame} variant="primary">
            Play Pictograph Match
          </Button>
        </div>
      </div>
    );
  }

  // ─── Detail View ─────────────────────────────────────────────────────

  if (view === "detail" && detail) {
    return (
      <div className="pictograph-gallery">
        <Button className="mb-md" onClick={backToGallery} variant="ghost">
          ← Back to Gallery
        </Button>

        <div className="pictograph-gallery__detail">
          <ClassificationBadge classification="pictograph" size="lg" />
          <MnemonicCard
            character={detail.data.glyph}
            classification="pictograph"
            radicalIds={[]}
            story={detail.data.etymology}
            isEdited={false}
          />
        </div>
      </div>
    );
  }

  // ─── Mini-Game View ──────────────────────────────────────────────────

  return (
    <div className="pictograph-gallery">
      <PictographMatchGame onBackToGallery={backToGallery} />
    </div>
  );
}
