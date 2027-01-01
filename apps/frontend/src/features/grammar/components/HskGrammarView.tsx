/**
 * @file features/grammar/components/HskGrammarView.tsx
 * @description The HSK grammar page's body (Epic 55 / Story 55-10): the level chips (HSK 1 and HSK 2), and the loading,
 *   failed, offline, empty and populated states of the patterns of the level. Presentational: the page owns the level
 *   and the data, and each pattern is a full-width button that opens the grammar hub.
 */
import { Alert, Empty, Skeleton } from "@coji831/spine-react";
import type { HskGoalLevel } from "@mandarin/shared-types";
import { Button, FilterChip } from "shared/components";
import { useHanzi } from "shared/hooks";
import type { GrammarByLevelStatus } from "../hooks/useGrammarByLevel";
import type { GrammarPatternData } from "../types";
import "./HskGrammarView.css";

/** The levels this page offers. The shared grammar filter offers 1 to 6; this page is levels 1 and 2 only. */
export const HSK_GRAMMAR_LEVELS: readonly HskGoalLevel[] = [1, 2];

export interface HskGrammarViewProps {
  level: HskGoalLevel;
  status: GrammarByLevelStatus;
  patterns: GrammarPatternData[];
  onLevelChange: (level: HskGoalLevel) => void;
  onRetry: () => void;
  onPatternClick: (pattern: GrammarPatternData) => void;
}

function LevelChips({
  level,
  onLevelChange,
}: {
  level: HskGoalLevel;
  onLevelChange: (level: HskGoalLevel) => void;
}) {
  return (
    <div role="group" aria-label="HSK level" className="flex gap-xs flex-wrap">
      {HSK_GRAMMAR_LEVELS.map((choice) => (
        <FilterChip
          key={choice}
          label={`HSK ${choice}`}
          selected={choice === level}
          onClick={() => onLevelChange(choice)}
        />
      ))}
    </div>
  );
}

export function HskGrammarView({
  level,
  status,
  patterns,
  onLevelChange,
  onRetry,
  onPatternClick,
}: HskGrammarViewProps) {
  const { text } = useHanzi();

  return (
    <div className="flex-col gap-md">
      <LevelChips level={level} onLevelChange={onLevelChange} />

      {status === "loading" ? (
        <div role="status" aria-label="Loading grammar patterns" className="flex-col gap-sm">
          <Skeleton variant="card" count={3} />
        </div>
      ) : null}

      {status === "failed" ? (
        <Alert tone="error" title="Grammar patterns could not load.">
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        </Alert>
      ) : null}

      {status === "offline" ? (
        <Alert tone="neutral" title="You are offline.">
          <p className="font-sm text-secondary m-0">
            Connect to the internet to see this level's patterns.
          </p>
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        </Alert>
      ) : null}

      {status === "ready" && patterns.length === 0 ? (
        <Empty
          title={`No grammar patterns at HSK ${level}`}
          description="Choose another level to see its patterns."
        />
      ) : null}

      {status === "ready" && patterns.length > 0 ? (
        <ul className="hsk-grammar-list flex-col gap-sm m-0 p-0" aria-label="Grammar patterns">
          {patterns.map((pattern) => (
            <li key={pattern.id} className="flex-col">
              <Button
                variant="secondary"
                className="hsk-grammar-list__row"
                onClick={() => onPatternClick(pattern)}
              >
                {text(pattern.structure)} · {text(pattern.name)}
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
