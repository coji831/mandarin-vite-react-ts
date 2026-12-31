/**
 * @file hooks/useContentBrowser.ts
 * @description Filter, paging and URL-sync state for ContentBrowser. Initial values come from
 * the URL; each change resets to page 1 and writes the URL with replace. Items load through
 * the content source whenever a filter changes, and a stale response is ignored.
 *
 * The phase-lookalike tab map is INERT (Story 25-3 / A25 tripwire): it stays inert only
 * because the sole caller passes `userPhase={4}`, and it must never grow into a gate.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CONTENT_TABS } from "../components/ContentBrowser/types";
import type { ContentItem, ContentSource, ContentType } from "../components/ContentBrowser/types";

export interface UseContentBrowserOptions {
  contentSource: ContentSource;
  defaultTab?: string;
  userPhase?: number;
}

export function useContentBrowser({
  contentSource,
  defaultTab = "all",
  userPhase = 1,
}: UseContentBrowserOptions) {
  const [searchParams, setSearchParams] = useSearchParams();

  // Derive initial state from URL params
  const initialTab = searchParams.get("tab") ?? defaultTab;
  const initialQuery = searchParams.get("q") ?? "";
  const initialHsk = searchParams.get("hsk") ? Number(searchParams.get("hsk")) : undefined;
  const initialPhase = searchParams.get("phase") ? Number(searchParams.get("phase")) : undefined;
  const initialPage = searchParams.get("page") ? Number(searchParams.get("page")) : 1;

  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [hskLevel, setHskLevel] = useState<number | undefined>(initialHsk);
  const [phase, setPhase] = useState<number | undefined>(initialPhase);
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(20);
  const [items, setItems] = useState<ContentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Phase-lookalike tab map — INERT (Story 25-3 / A25 tripwire).
  // This is the second phase map in the app and it is NOT sanctioned: BM-1 L6
  // makes the roadmap "signals, not walls", so nav/content locks are not a
  // pattern post-A25. It stays inert today only because the sole caller
  // (`LibraryPage`) passes `userPhase={4}`; nothing here should ever grow into
  // a gate. Deferred to the epic-26 copy pass (recorded in the 25-3 impl doc).
  const visibleTabs = useMemo(() => {
    const phaseAccess: Record<string, number> = {
      foundations: 1,
      radical: 2,
      grammar: 2,
      phonetic: 3,
      reader: 3,
      chengyu: 4,
    };

    return CONTENT_TABS.map((tab) => {
      if (tab.id === "all") return { ...tab, isLocked: false };
      const requiredPhase = phaseAccess[tab.id];
      return {
        ...tab,
        isLocked: requiredPhase ? userPhase < requiredPhase : false,
      };
    });
  }, [userPhase]);

  // Sync state to URL params
  const syncUrlParams = useCallback(
    (params: Record<string, string | undefined>) => {
      const newParams = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === "" || value === "all") {
          newParams.delete(key);
        } else {
          newParams.set(key, value);
        }
      }
      setSearchParams(newParams, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setPage(1);
    syncUrlParams({ tab: tab === defaultTab ? undefined : tab, page: undefined });
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    setPage(1);
    syncUrlParams({ q: query || undefined, page: undefined });
  };

  const handleHskLevelChange = (level: number | undefined) => {
    setHskLevel(level);
    setPage(1);
    syncUrlParams({ hsk: level?.toString(), page: undefined });
  };

  const handlePhaseChange = (p: number | undefined) => {
    setPhase(p);
    setPage(1);
    syncUrlParams({ phase: p?.toString(), page: undefined });
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    syncUrlParams({ page: newPage > 1 ? newPage.toString() : undefined });
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setPage(1);
  };

  // Determine the content type filter based on active tab
  const contentTypeFilter = useMemo(() => {
    if (activeTab === "all") return undefined;
    return activeTab as ContentType;
  }, [activeTab]);

  // Load data when filters change
  useEffect(() => {
    let cancelled = false;

    const loadItems = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const result = await contentSource.getItems({
          contentType: contentTypeFilter,
          searchQuery: searchQuery || undefined,
          hskLevel,
          phase,
          page,
          pageSize,
        });

        if (!cancelled) {
          setItems(result.items);
          setTotal(result.total);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load content");
          setItems([]);
          setTotal(0);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadItems();

    return () => {
      cancelled = true;
    };
  }, [contentSource, contentTypeFilter, searchQuery, hskLevel, phase, page, pageSize]);

  // Determine whether any filter is active
  const hasActiveFilters = hskLevel !== undefined || phase !== undefined || searchQuery !== "";
  const activeFilterCount = [
    hskLevel !== undefined,
    phase !== undefined,
    searchQuery !== "",
  ].filter(Boolean).length;

  const handleClearAllFilters = useCallback(() => {
    setHskLevel(undefined);
    setPhase(undefined);
    setSearchQuery("");
    setPage(1);
    syncUrlParams({ hsk: undefined, phase: undefined, q: undefined, page: undefined });
  }, [syncUrlParams]);

  const handleTabSuggestion = useCallback(
    (tab: ContentType) => {
      handleTabChange(tab);
    },
    [handleTabChange],
  );

  return {
    activeTab,
    visibleTabs,
    searchQuery,
    hskLevel,
    phase,
    page,
    pageSize,
    items,
    total,
    isLoading,
    error,
    hasActiveFilters,
    activeFilterCount,
    handleTabChange,
    handleSearchChange,
    handleHskLevelChange,
    handlePhaseChange,
    handlePageChange,
    handlePageSizeChange,
    handleClearAllFilters,
    handleTabSuggestion,
  };
}
