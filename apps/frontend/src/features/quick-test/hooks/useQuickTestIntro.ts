/**
 * @file features/quick-test/hooks/useQuickTestIntro.ts
 * @description Intro state (Epic 55 / Story 55-14). Loads the ten questions through the service (never `apiClient`)
 * and starts a fresh test in the store:
 *   - loading while the request is in flight; Begin is disabled;
 *   - ready once the questions are in the store; Begin is enabled;
 *   - error on any failure, retried by `retry`;
 *   - offline when the browser is offline and no questions are loaded; no request is sent.
 */
import { useCallback, useEffect, useState } from "react";
import { useOnlineStatus } from "features/audio-first";
import { fetchQuickTestQuestions } from "../services";
import { useQuickTestStore } from "../stores";

export type QuickTestIntroStatus = "loading" | "ready" | "error" | "offline";

export interface UseQuickTestIntroResult {
  status: QuickTestIntroStatus;
  retry: () => void;
}

export function useQuickTestIntro(): UseQuickTestIntroResult {
  const online = useOnlineStatus();
  const start = useQuickTestStore((s) => s.start);
  const [status, setStatus] = useState<QuickTestIntroStatus>("loading");

  const load = useCallback(async () => {
    if (!online) {
      setStatus("offline");
      return;
    }
    setStatus("loading");
    try {
      const questions = await fetchQuickTestQuestions();
      start(questions);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [online, start]);

  useEffect(() => {
    void load();
  }, [load]);

  return { status, retry: () => void load() };
}
