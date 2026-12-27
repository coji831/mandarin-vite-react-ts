/**
 * @file pages/learn/foundations/FoundationsReferencePage.tsx
 * @description The dense FOUNDATIONS REFERENCE — the 409-cell index, at
 * `/library/foundations/reference` (rework-proposal §3).
 *
 * This is the surface the old `/library/foundations` tab bar was: five sibling
 * references (Pinyin, Tones, Strokes, Animations, Pictographs). It survives
 * intact and stays searchable/scan-able — but it is no longer the first-run
 * task. The Blueprint (`/library/foundations`, wizard/Focus) is, and the two link
 * to each other: the Blueprint's header offers "Reference" on every step, and
 * this page's header offers "Blueprint" back. A one-way link made the reference
 * feel like an escape hatch rather than the destination it is.
 *
 * Rework §1: the Pictographs tab is NOT locked. `lockedTabs` / `getLockPhase` /
 * "Complete Phase 2 to unlock" are gone — BM-1 L6 makes the roadmap signals,
 * not walls, and a lock that clicks through teaches the learner to distrust the
 * chrome. Phase survives as `data-phase` metadata only.
 *
 * Story 21.21: Pictograph Warmup (Gallery + Mini-game).
 * Story 22.4 follow-up (Issue 4): active tab is URL-driven via
 * useSearchParamState — `?tab=` seeds the tab (URL wins over the `initialTab`
 * default), writes use replace so Back exits the page, and the param is omitted
 * when it matches the default (canonical URL).
 */
import {
  FOUNDATION_SECTIONS,
  FOUNDATION_SECTION_LABELS,
  type FoundationSectionId,
} from "@mandarin/shared-constants";
import { useNavigate } from "react-router-dom";
import { Tabs } from "@coji831/spine-react";
import { Button, Icon, PageHeader, PageShell, PageStack } from "shared/components";
import type { TabConfig } from "@coji831/spine-react";
import type { IconName } from "shared/components";
import { library_foundations, SEARCH_PARAMS } from "shared/constants";
import { useSearchParamState } from "shared/hooks";
import { PictographGallery, FoundationsProgressBar } from "features/foundations";
import { PivotReadiness } from "features/readers/components";
import { PinyinTab } from "./PinyinTab";
import { TonesTab } from "./TonesTab";
import { StrokeReferenceTab } from "./StrokeReferenceTab";
import { StrokeAnimationTab } from "./StrokeAnimationTab";

/** Tab icons are sanctioned `Icon` names — emoji is not an icon (ADR-010 / Q8). */
const SECTION_ICONS: Record<FoundationSectionId, IconName> = {
  pinyin: "letters",
  tones: "audio",
  strokes: "edit",
  animations: "play",
};

const PICTOGRAPH_TAB: TabConfig = {
  id: "pictographs",
  label: "Pictographs",
  icon: <Icon name="image" size={16} aria-hidden />,
};

const TABS_CONFIG: TabConfig[] = [
  ...FOUNDATION_SECTIONS.map((id) => ({
    id,
    label: FOUNDATION_SECTION_LABELS[id],
    icon: <Icon name={SECTION_ICONS[id]} size={16} aria-hidden />,
  })),
  PICTOGRAPH_TAB,
];

/** Whitelist of valid tab ids — anything else (or absent) falls back to the default. */
const TAB_IDS = new Set<string>(TABS_CONFIG.map((tab) => tab.id));

export function FoundationsReferencePage({
  initialTab = "pinyin",
}: {
  initialTab?: FoundationSectionId | "pictographs";
}) {
  const navigate = useNavigate();
  // URL wins in prod (`?tab=tones`); `initialTab` is the story/default fallback.
  const [activeTab, setActiveTab] = useSearchParamState<string>(SEARCH_PARAMS.tab, {
    defaultValue: initialTab,
    parse: (raw) => (raw && TAB_IDS.has(raw) ? raw : null),
  });
  // Phase is sequencing metadata surfaced as progress, never as a lock.

  return (
    <PageShell archetype="reports">
      <PageStack size="default">
        <PageHeader
          title="Foundations Reference"
          description="Every initial, final, tone pair and stroke in one place. The guided path is the Blueprint."
        >
          {/* The pair is mutual: the Blueprint links here from every step, and
              this page links back — the reference is a destination, not a dead
              end reached by accident. */}
          <Button variant="ghost" size="sm" onClick={() => navigate(library_foundations)}>
            Blueprint
          </Button>
        </PageHeader>
        {/* Story 40-7: the readiness diagnostic on the reports archetype. One sentence, a
            Badge, never a score; it never blocks the reference. Renders nothing for a guest. */}
        <PivotReadiness />
        <div className="flex-col">
          {/* `align="center"` centred five long labels in a 741px container: the bar
              overflowed BOTH sides, and flex centring leaves the start unreachable, so the
              first tab rendered as "ers Pinyin". Start-aligned, the bar scrolls. */}
          <Tabs tabs={TABS_CONFIG} activeTab={activeTab} onTabChange={setActiveTab} align="start">
            {activeTab === "pinyin" && <PinyinTab />}
            {activeTab === "tones" && <TonesTab />}
            {activeTab === "strokes" && <StrokeReferenceTab />}
            {activeTab === "animations" && <StrokeAnimationTab />}
            {activeTab === "pictographs" && <PictographGallery />}
          </Tabs>

          <FoundationsProgressBar />
        </div>
      </PageStack>
    </PageShell>
  );
}
