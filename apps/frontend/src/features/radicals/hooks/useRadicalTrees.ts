/**
 * @file hooks/useRadicalTrees.ts
 * @description State for the Radical Trees tab: phase gate, mastered-radical progress,
 * chip selection, search filter and the per-radical character cache.
 * Story 19.4: Radical Trees (Phase 3)
 */

import { useState, useEffect, useCallback, useMemo } from "react";
import { usePhaseGate } from "shared/hooks";
import {
  radicalProgressService,
  type RadicalProgressItem,
} from "../services/radicalProgressService";
import type { RadicalData } from "../types";
import { radicalsService } from "../services/radicalsService";

export type RadicalCharacter = { glyph: string; pinyin: string; meaning: string };

export interface UseRadicalTreesResult {
  isPhase3: boolean;
  phaseGateLoading: boolean;
  searchQuery: string;
  filteredChips: RadicalData[];
  masteredRadicals: RadicalData[];
  activeRadical: RadicalData | null;
  progressError: string | null;
  progressLoading: boolean;
  handleSearchChange: (query: string) => void;
  handleChipClick: (id: string) => void;
  getCharactersForRadical: (radical: RadicalData) => Promise<RadicalCharacter[]>;
  loadMasteredRadicals: () => Promise<void>;
}

export function useRadicalTrees(
  radicals: RadicalData[],
  radicalsLoading: boolean,
): UseRadicalTreesResult {
  const { phaseGate, isLoading: phaseGateLoading } = usePhaseGate();
  // If API fails (null phaseGate), default to Phase 1 in prod, Phase 3 in dev
  const defaultPhase = import.meta.env.DEV ? 3 : 1;
  const effectivePhase = phaseGate?.currentPhase ?? defaultPhase;
  const isPhase3 = effectivePhase >= 3;

  const [masteredRadicals, setMasteredRadicals] = useState<RadicalData[]>([]);
  const [progressLoading, setProgressLoading] = useState(false);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedChipId, setSelectedChipId] = useState<string | null>(null);

  // Build character mapping from radical data via API with caching
  const [charactersCache, setCharactersCache] = useState<Map<string, RadicalCharacter[]>>(
    new Map(),
  );

  const getCharactersForRadical = useCallback(
    async (radical: RadicalData): Promise<RadicalCharacter[]> => {
      if (charactersCache.has(radical.id)) {
        return charactersCache.get(radical.id)!;
      }
      try {
        const result = await radicalsService.getRadicalCharacters(radical.id);
        setCharactersCache((prev) => new Map(prev).set(radical.id, result.characters));
        return result.characters;
      } catch {
        return [];
      }
    },
    [charactersCache],
  );

  // Filter mastered radicals by search query
  const filteredChips = useMemo(() => {
    if (!searchQuery.trim()) return masteredRadicals;
    const query = searchQuery.toLowerCase();
    return masteredRadicals.filter(
      (r) =>
        r.glyph.includes(query) ||
        r.meaning.toLowerCase().includes(query) ||
        r.name_pinyin.toLowerCase().includes(query),
    );
  }, [masteredRadicals, searchQuery]);

  // Determine the selected radical — either from chip or first mastered
  const activeRadical = useMemo(() => {
    if (selectedChipId) {
      return masteredRadicals.find((r) => r.id === selectedChipId) ?? null;
    }
    return masteredRadicals.length > 0 ? masteredRadicals[0] : null;
  }, [masteredRadicals, selectedChipId]);

  // Fetch mastered radicals for Phase 3 view
  const loadMasteredRadicals = useCallback(async () => {
    setProgressLoading(true);
    setProgressError(null);
    try {
      const progressData = await radicalProgressService.getRadicalProgress();
      const masteredIds = new Set(
        progressData
          .filter((item: RadicalProgressItem) => item.memorized)
          .map((item: RadicalProgressItem) => item.radicalId),
      );
      const mastered = radicals.filter((r) => masteredIds.has(r.id));
      setMasteredRadicals(mastered);
      // Default select the first mastered radical
      if (mastered.length > 0) {
        setSelectedChipId(mastered[0].id);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load radical progress";
      setProgressError(message);
    } finally {
      setProgressLoading(false);
    }
  }, [radicals]);

  // Load mastered radicals on mount when radicals are ready
  useEffect(() => {
    if (radicals.length > 0 && !radicalsLoading && isPhase3) {
      loadMasteredRadicals();
    }
  }, [radicals.length, radicalsLoading, isPhase3, loadMasteredRadicals]);

  const handleChipClick = useCallback((id: string) => {
    setSelectedChipId(id);
  }, []);

  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  return {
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
  };
}
