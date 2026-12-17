/**
 * @file hooks/useToneGateLink.ts
 * @description Sequencing hint for the goal router (Epic 31 Story 31-9; moved
 * Epic 30 Story 30.7 link clause).
 *
 * Reads the server's gate pass state from `GET /v1/tone-gate/status` through
 * the tone-gate service (never `apiClient`) to decide whether the router
 * surface shows a link to `/learn/tone-gate`. Link-only: no guard, no
 * redirect, no client pass computation (`status.passed` is server truth).
 *
 * A failed status read is treated as unknown — no link, no error state — so
 * the router's own flow is never locked or hidden by the hint fetch.
 */
import { useEffect, useState } from "react";
import { getToneGateStatus } from "features/tone-gate";

export type UseToneGateLinkResult = {
  /** True only when the server explicitly reports the gate as unpassed. */
  showToneGateLink: boolean;
};

export function useToneGateLink(): UseToneGateLinkResult {
  const [showToneGateLink, setShowToneGateLink] = useState(false);

  useEffect(() => {
    let isMounted = true;
    getToneGateStatus()
      .then((status) => {
        if (isMounted) setShowToneGateLink(status.passed === false);
      })
      .catch(() => {
        // Unknown status → no link; never a false link or a blocking error.
        if (isMounted) setShowToneGateLink(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  return { showToneGateLink };
}
