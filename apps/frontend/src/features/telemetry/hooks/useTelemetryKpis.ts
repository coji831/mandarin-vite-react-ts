/**
 * @file features/telemetry/hooks/useTelemetryKpis.ts
 * @description Loads the KPI report for the admin reports page (Epic 47 / Story 47-10).
 *   - Online: fetches the report on mount; `status` moves loading -> ready | error.
 *   - Offline: no request is sent and `offline` is true.
 *   - `retry` reloads the report after an error.
 */
import { useCallback, useEffect, useState } from "react";
import type { KpiReport } from "@mandarin/shared-types";
import { useOnlineStatus } from "features/audio-first";
import { fetchTelemetryKpis } from "../services";

export type TelemetryLoadStatus = "loading" | "ready" | "error";

export interface UseTelemetryKpisResult {
  report: KpiReport | null;
  status: TelemetryLoadStatus;
  offline: boolean;
  retry: () => void;
}

export function useTelemetryKpis(): UseTelemetryKpisResult {
  const online = useOnlineStatus();
  const [report, setReport] = useState<KpiReport | null>(null);
  const [status, setStatus] = useState<TelemetryLoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!online) return;
    let cancelled = false;
    setStatus("loading");
    fetchTelemetryKpis()
      .then((data) => {
        if (cancelled) return;
        setReport(data);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [online, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { report, status, offline: !online, retry };
}
