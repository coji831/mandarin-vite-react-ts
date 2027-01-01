/**
 * @file hooks/useSpeakArrival.ts
 * @description What one speaking screen sent the other (Epic 56 Story 56-5): to `/speak`, the later state or the
 *   prompt just finished, whose log sheet the hub opens; to `/speak/prompt`, the prompt to redo. Router state outlives
 *   a reload and a Back, so it is read once and taken off the history entry. It stays for this visit; the next
 *   navigation drops it.
 */
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { SpeakRouteState } from "../types";

export function useSpeakArrival(): SpeakRouteState | null {
  const { pathname, search, hash, state, key } = useLocation();
  const navigate = useNavigate();
  const arriving = state as SpeakRouteState | null;
  /** `key` is the cleared history entry's, known on the first render after the clearing. */
  const [kept, setKept] = useState<{ arrival: SpeakRouteState; key: string | null } | null>(null);
  const cleared = useRef<SpeakRouteState | null>(null);

  if (arriving && kept?.arrival !== arriving) setKept({ arrival: arriving, key: null });
  else if (!arriving && kept && kept.key === null) setKept({ ...kept, key });

  useEffect(() => {
    if (!arriving || cleared.current === arriving) return;
    cleared.current = arriving;
    navigate({ pathname, search, hash }, { replace: true, state: null });
  }, [arriving, pathname, search, hash, navigate]);

  if (arriving) return arriving;
  return kept && (kept.key === null || kept.key === key) ? kept.arrival : null;
}
