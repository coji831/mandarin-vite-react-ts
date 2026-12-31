/**
 * @file features/grammar/hooks/useGrammarByLevel.ts
 * @description The grammar patterns of one HSK level for the HSK grammar page (Epic 55 / Story 55-10). Loads
 *   `GET /v1/grammar/patterns?hskLevel=` through `grammarService`; the level is an input the page owns. A browser with
 *   no connection is reported as `offline` without a request. `retry` loads the same level again.
 */
import { useCallback, useEffect, useState } from "react";
import type { HskGoalLevel } from "@mandarin/shared-types";
import { grammarService } from "../services/grammarService";
import type { GrammarPatternData } from "../types";

export type GrammarByLevelStatus = "loading" | "ready" | "failed" | "offline";

export interface UseGrammarByLevelResult {
  status: GrammarByLevelStatus;
  /** The patterns of the level, empty unless `status` is `ready`. */
  patterns: GrammarPatternData[];
  /** Loads the level again (after a failure or once the connection returns). */
  retry: () => void;
}

/** A load is refused without a request while the browser reports no connection. */
function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

export function useGrammarByLevel(level: HskGoalLevel): UseGrammarByLevelResult {
  const [state, setState] = useState<{
    status: GrammarByLevelStatus;
    patterns: GrammarPatternData[];
  }>({ status: "loading", patterns: [] });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (isOffline()) {
      setState({ status: "offline", patterns: [] });
      return;
    }
    let active = true;
    setState({ status: "loading", patterns: [] });
    grammarService
      .loadPatterns({ hskLevel: level })
      .then((patterns) => {
        if (active) setState({ status: "ready", patterns });
      })
      .catch(() => {
        if (active) setState({ status: "failed", patterns: [] });
      });
    return () => {
      active = false;
    };
  }, [level, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  return { status: state.status, patterns: state.patterns, retry };
}
