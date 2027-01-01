/**
 * @file features/session/hooks/useHasSavedRun.ts
 * @description Whether the signed-in learner has a saved daily run (Epic 55 / Story 55-16). The HSK page's resume state
 *   and the run's Close on `session-new` both read it, so there is one read of `GET /v1/session/run`. A guest has no
 *   saved run; a failed read counts as none, because the resume line and the Close target are optional.
 */
import { useEffect, useState } from "react";
import { fetchSavedRun } from "../services/sessionRunService";

export function useHasSavedRun(signedIn: boolean): boolean {
  const [has, setHas] = useState(false);
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    fetchSavedRun()
      .then((run) => {
        if (active) setHas(run !== null);
      })
      .catch(() => {
        if (active) setHas(false);
      });
    return () => {
      active = false;
    };
  }, [signedIn]);
  return signedIn && has;
}
