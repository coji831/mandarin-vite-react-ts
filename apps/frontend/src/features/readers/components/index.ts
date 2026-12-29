/**
 * @file components/index.ts
 * @description Barrel exports for readers feature components.
 * Phase 2: AudioControlBarProps simplified, SentenceDisplayProps updated
 *   (audio props removed — reads audioStore directly).
 */
export { ReadList } from "./ReadList";
export type { ReadListProps } from "./ReadList";
export { SentenceDisplay } from "./SentenceDisplay";
export type { SentenceDisplayProps, SentenceData } from "./SentenceDisplay";
export { ReadingView } from "./ReadingView";
export type { ReadingViewProps, ReadingSurface } from "./ReadingView";
export type { PassageDetail } from "./ReadingView";
export { WordPopover } from "./WordPopover";
export { PivotPreviewPanel } from "./PivotPreviewPanel";
export type { PivotPreviewPanelProps } from "./PivotPreviewPanel";
export { AudioControlBar } from "./AudioControlBar";
export type { AudioControlBarProps } from "./AudioControlBar";
export { ImeDrill } from "./ImeDrill";
export type { ImeDrillProps } from "./ImeDrill";
export { PivotReadiness } from "./PivotReadiness";
