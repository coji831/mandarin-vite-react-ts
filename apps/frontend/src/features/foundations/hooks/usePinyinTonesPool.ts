/**
 * @file features/foundations/hooks/usePinyinTonesPool.ts
 * @description Loads the pinyin/tones reference pool once per mount for the Pinyin and Tones tabs. The service
 * caches the pool; a failed load shows the error state and `retry` clears it. Stories 18.2 and 18.3.
 */
import { useEffect, useRef, useState } from "react";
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
  const fetchAttempted = useRef(false);

  useEffect(() => {
    if (fetchAttempted.current) return;
    fetchAttempted.current = true;

    const loadData = async () => {
      try {
        const pool = await foundationsService.getPinyinTonesPool();
        setData(pool);
      } catch {
        fetchAttempted.current = false; // Allow retry
        setHasError(true);
      }
    };
    loadData();
  }, []);

  const retry = () => {
    fetchAttempted.current = false;
    setHasError(false);
    setData(null);
  };

  return { data, hasError, retry };
}
