/**
 * @file ReadList.tsx
 * @description The read list (Epic 54 / Story 54-2): HSK level chips, the texts at the
 * level as cards, and the empty, loading and error states from the `read` frames.
 * No API and no navigation: the page wires the choices. The only hook is the shared script
 * hook, so a title follows the traditional-script preference like the other reader surfaces.
 */
import { Alert, Box, Button } from "@coji831/spine-react";
import { useHanzi } from "shared/hooks";
import { READ_LEVELS, readListDetail } from "../utils/readList";
import type { PassageSummary } from "../types/api";

export type ReadListProps = {
  /** The HSK level the chips show as selected. */
  level: number;
  onLevelChange: (level: number) => void;
  /** Texts at `level`, already in list order. */
  passages: readonly PassageSummary[];
  /** A guest sees titles only. */
  isGuest: boolean;
  isLoading: boolean;
  hasError: boolean;
  /** True when loading is done, nothing failed, and the level has no text. */
  isEmpty: boolean;
  /** True when the browser reports no connection, for the offline copy. */
  isOffline: boolean;
  onRetry: () => void;
  onOpen: (passageId: string) => void;
  onOpenTyping: () => void;
  onShowEasierLevel: () => void;
};

/** One text: its title (script-aware), the detail after it, and Open. */
function ReadListCard({
  passage,
  isGuest,
  onOpen,
}: {
  passage: PassageSummary;
  isGuest: boolean;
  onOpen: (passageId: string) => void;
}) {
  const { text, lang } = useHanzi();
  const detail = readListDetail(passage, isGuest);
  return (
    <Box variant="card" padding="md" className="flex-col gap-xs">
      <p className="m-0" lang={lang}>
        {text(passage.title)}
        {detail !== null && ` · ${detail}`}
      </p>
      <Button
        variant="secondary"
        size="md"
        aria-label={`Open ${passage.title}`}
        onClick={() => onOpen(passage.id)}
      >
        Open
      </Button>
    </Box>
  );
}

function ReadListStatus({ isOffline, onRetry }: { isOffline: boolean; onRetry: () => void }) {
  return (
    <Alert tone="neutral" title="Texts could not be loaded.">
      {isOffline && <p className="m-0">You are offline. Texts load when you are back online.</p>}
      <Button variant="primary" size="md" className="w-full" onClick={onRetry}>
        Try again
      </Button>
    </Alert>
  );
}

export function ReadList({
  level,
  onLevelChange,
  passages,
  isGuest,
  isLoading,
  hasError,
  isEmpty,
  isOffline,
  onRetry,
  onOpen,
  onOpenTyping,
  onShowEasierLevel,
}: ReadListProps) {
  let content;
  if (hasError) {
    content = <ReadListStatus isOffline={isOffline} onRetry={onRetry} />;
  } else if (isLoading) {
    content = (
      <div role="status" aria-label="Loading texts" className="flex-col gap-sm">
        <Box variant="card" padding="md">
          <p className="m-0">Loading…</p>
        </Box>
        <Box variant="card" padding="md">
          <p className="m-0">Loading…</p>
        </Box>
      </div>
    );
  } else if (isEmpty) {
    content = (
      <Alert tone="neutral" title="No passage at your level yet.">
        {level > READ_LEVELS[0] && (
          <Button variant="primary" size="md" className="w-full" onClick={onShowEasierLevel}>
            Show an easier level
          </Button>
        )}
      </Alert>
    );
  } else {
    content = (
      <div className="flex-col gap-sm">
        {passages.map((passage) => (
          <ReadListCard key={passage.id} passage={passage} isGuest={isGuest} onOpen={onOpen} />
        ))}
      </div>
    );
  }

  return (
    <div className="flex-col gap-md w-full">
      <div role="group" aria-label="HSK level" className="grid-3-col gap-sm">
        {READ_LEVELS.map((hskLevel) => {
          const selected = hskLevel === level;
          return (
            <Button
              key={hskLevel}
              variant={selected ? "primary" : "secondary"}
              size="md"
              aria-pressed={selected}
              onClick={() => onLevelChange(hskLevel)}
            >
              HSK {hskLevel}
            </Button>
          );
        })}
      </div>
      {content}
      {!hasError && !isLoading && !isEmpty && (
        <Button variant="secondary" size="md" onClick={onOpenTyping}>
          Practise typing Pinyin
        </Button>
      )}
    </div>
  );
}
