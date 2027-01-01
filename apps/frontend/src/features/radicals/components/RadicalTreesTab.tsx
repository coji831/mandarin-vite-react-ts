/**
 * @file components/RadicalTreesTab.tsx
 * @description Radical Trees sub-view — Phase 2 (locked teaser) or Phase 3 tree visualization
 * Story 19.4: Radical Trees (Phase 3)
 *
 * Phase 2 (currentPhase < 3): Shows locked teaser explaining trees unlock in Phase 3.
 * Phase 3 (currentPhase >= 3): Delegates to Phase3TreeView.
 *
 * The Browse/Trees toggle is owned by RadicalsPage (page-level) — this component has no
 * internal toggle to avoid duplicate controls. State lives in `useRadicalTrees`.
 */

import { Phase3TreeView } from "./Phase3TreeView";
import { PhoneticTreeView } from "./PhoneticTreeView";
import { Empty, Skeleton } from "@coji831/spine-react";
import { Icon } from "shared/components";
import type { RadicalData } from "../types";
import { useRadicalTrees } from "../hooks/useRadicalTrees";
import "./RadicalTreesTab.css";

interface RadicalTreesTabProps {
  radicals: RadicalData[];
  isLoading: boolean;
  treeMode: "radical" | "phonetic";
}

export function RadicalTreesTab({
  radicals,
  isLoading: radicalsLoading,
  treeMode,
}: RadicalTreesTabProps) {
  const {
    isPhase3,
    phaseGateLoading,
    searchQuery,
    filteredChips,
    masteredRadicals,
    activeRadical,
    progressError,
    progressLoading,
    handleSearchChange,
    handleChipClick,
    getCharactersForRadical,
    loadMasteredRadicals,
  } = useRadicalTrees(radicals, radicalsLoading);

  // Loading state
  if (radicalsLoading || phaseGateLoading) {
    return (
      <div className="radical-trees-tab w-full">
        <div className="radical-trees-tab__loading flex-col flex-center p-xl">
          <Skeleton variant="custom" height="60px" className="w-full radius-lg" />
          <span className="text-muted font-sm">Loading…</span>
        </div>
      </div>
    );
  }

  // --- Phonetic tree (available in Phase 2 preview or Phase 3 full) ---
  if (treeMode === "phonetic") {
    return (
      <div className="radical-trees-tab w-full">
        <PhoneticTreeView isPhase3={isPhase3} />
      </div>
    );
  }

  // --- Phase 2: Locked teaser (Trees tab clicked but user not yet Phase 3) ---
  if (!isPhase3) {
    return (
      <div className="radical-trees-tab w-full">
        <div className="flex-col flex-center p-xl gap-md">
          <Empty
            icon={<Icon name="lock" />}
            title="Radical Trees"
            description="Master radicals and pass the Phase 2 quiz to unlock tree visualization."
          />
        </div>
      </div>
    );
  }

  // --- Phase 3: Radical tree view ---
  return (
    <div className="radical-trees-tab w-full">
      <Phase3TreeView
        searchQuery={searchQuery}
        filteredChips={filteredChips}
        masteredRadicals={masteredRadicals}
        activeRadical={activeRadical}
        progressError={progressError}
        progressLoading={progressLoading}
        onSearchChange={handleSearchChange}
        onChipClick={handleChipClick}
        onRetry={loadMasteredRadicals}
        getCharactersForRadical={getCharactersForRadical}
      />
    </div>
  );
}
