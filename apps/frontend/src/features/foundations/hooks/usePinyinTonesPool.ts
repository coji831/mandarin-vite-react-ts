/**
 * @file features/foundations/hooks/usePinyinTonesPool.ts
 * @description Loads the pinyin/tones reference pool for the Pinyin and Tones tabs. The service caches the pool; a
 * failed load shows the error state. `retry` clears the error and loads the pool again: the attempt counter is an
 * effect dependency, so the request runs again and the page leaves the loading state. Stories 18.2 and 18.3.
 */
import { useCallback, useEffect, useState } from "react";
import { foundationsService } from "../services/foundationsService";
import type { PinyinTonesPool } from "../types";

export interface UsePinyinTonesPoolResult {
  data: PinyinTonesPool | null;
  hasError: boolean;
  retry: () => void;
}

export function usePinyinTonesPool(): UsePinyinTonesPoolResult {
  const [data, setData] = useState<PinyinTonesPool | null>(null);
  const [hasError, setHasError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    foundationsService
      .getPinyinTonesPool()
      .then((pool) => {
        if (active) setData(pool);
      })
      .catch(() => {
        if (active) setHasError(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setHasError(false);
    setData(null);
    setAttempt((value) => value + 1);
  }, []);

  return { data, hasError, retry };
}
