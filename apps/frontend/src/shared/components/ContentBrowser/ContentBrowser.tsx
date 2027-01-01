/**
 * ContentBrowser Component
 *
 * Main composition component providing a unified mixed-card grid with
 * type badges, search bar, filter dropdowns, and tab-based filtering.
 * Story 17.7: Content Browser Infrastructure.
 *
 * Features:
 * - Tab-based content type filtering
 * - Debounced search across Chinese/pinyin/english
 * - HSK level and phase filter dropdowns
 * - Paginated responsive card grid
 * - URL search param persistence for shareable state
 * - Loading and error states
 *
 * Usage:
 * ```tsx
 * <ContentBrowser contentSource={myContentSource} />
 * ```
 */

import { Box, Chip } from "@coji831/spine-react";
import { Button, Dropdown, Icon } from "shared/components";
import { useContentBrowser } from "shared/hooks";
import type { ContentItem, ContentSource } from "./types";
import { TabBar } from "./TabBar";
import { SearchBar } from "./SearchBar";
import { ContentGrid } from "./ContentGrid";
import "./ContentBrowser.css";

export { ContentBrowser };

function ContentBrowser({
  contentSource,
  defaultTab = "all",
  userPhase = 1,
  onItemClick,
  activeItemId,
}: {
  contentSource: ContentSource;
  defaultTab?: string;
  userPhase?: number;
  /** Called when a card is activated — the Library opens the lexical hub here. */
  onItemClick?: (item: ContentItem) => void;
  /** Id of the item currently open in the hub (non-colour "current" cue). */
  activeItemId?: string | null;
}) {
  const {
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
  } = useContentBrowser({ contentSource, defaultTab, userPhase });

  if (error) {
    return (
      <div className="content-browser flex flex-col gap-lg text-secondary" role="alert">
        <Box
          variant="error"
          padding="xl"
          className="content-browser__error text-center bg-surface-dark-alt radius-md flex-col gap-md"
        >
          <p className="text-error font-md">Error: {error}</p>
          <div>
            <Button variant="primary" size="sm" onClick={() => window.location.reload()}>
              Retry
            </Button>
          </div>
        </Box>
      </div>
    );
  }

  return (
    <div className="content-browser flex flex-col gap-lg text-secondary">
      <TabBar activeTab={activeTab} onTabChange={handleTabChange} tabs={visibleTabs} />

      <Box variant="dark" padding="md" className="content-browser__toolbar flex flex-wrap gap-sm">
        {/* Search */}
        <div className="content-browser__toolbar-group flex-col">
          <label
            htmlFor="library-search"
            className="font-xs text-secondary text-uppercase tracking-wide"
          >
            Search
          </label>
          <SearchBar
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Chinese, pinyin, or English..."
          />
        </div>

        {/* HSK Level dropdown */}
        <div className="content-browser__toolbar-group flex-col gap-xs">
          <Dropdown<number | null>
            value={hskLevel ?? null}
            onChange={(val) => handleHskLevelChange(val === null ? undefined : val)}
            options={[
              { value: null, label: "All" },
              { value: 1, label: "HSK 1" },
              { value: 2, label: "HSK 2" },
              { value: 3, label: "HSK 3" },
              { value: 4, label: "HSK 4" },
              { value: 5, label: "HSK 5" },
              { value: 6, label: "HSK 6" },
            ]}
            label="HSK Level"
            id="hsk-level-select"
            ariaLabel="HSK Level filter"
          />
        </div>

        {/* Phase dropdown */}
        <div className="content-browser__toolbar-group flex-col gap-xs">
          <Dropdown<number | null>
            value={phase ?? null}
            onChange={(val) => handlePhaseChange(val === null ? undefined : val)}
            options={[
              { value: null, label: "All" },
              { value: 1, label: "Phase 1" },
              { value: 2, label: "Phase 2" },
              { value: 3, label: "Phase 3" },
              { value: 4, label: "Phase 4" },
            ]}
            label="Phase"
            id="phase-select"
            ariaLabel="Phase filter"
          />
        </div>

        {/* Clear button */}
        <div className="content-browser__toolbar-group flex-col">
          <span className="font-xs text-secondary text-uppercase tracking-wide">&nbsp;</span>
          <Button
            variant="ghost"
            size="sm"
            disabled={!hasActiveFilters}
            onClick={handleClearAllFilters}
            aria-label="Clear all filters"
          >
            {activeFilterCount > 0 && (
              <Chip interactive={false} variant="primary" size="sm" count={activeFilterCount} />
            )}
            <Icon name="cross" size={16} aria-hidden />
            Clear all
          </Button>
        </div>
      </Box>

      <ContentGrid
        items={items}
        total={total}
        page={page}
        pageSize={pageSize}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
        onItemClick={onItemClick}
        activeItemId={activeItemId}
        isLoading={isLoading}
        onClearFilters={handleClearAllFilters}
        onTabSuggestion={handleTabSuggestion}
      />
    </div>
  );
}
