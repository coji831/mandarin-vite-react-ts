/**
 * LegacyRedirect — sends a moved address to its new one, keeping the path
 * parameters, query, hash and navigation state. Replaces the history entry, so
 * Back does not loop.
 */
import { generatePath, Navigate, useLocation, useParams } from "react-router-dom";

export function LegacyRedirect({ to }: { to: string }) {
  const { search, hash, state } = useLocation();
  // generatePath re-encodes each parameter.
  const params = useParams();
  return (
    <Navigate to={{ pathname: generatePath(to, params), search, hash }} state={state} replace />
  );
}
