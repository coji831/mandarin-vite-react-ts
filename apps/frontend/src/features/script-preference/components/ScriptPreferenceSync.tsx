/**
 * @file features/script-preference/components/ScriptPreferenceSync.tsx
 * @description Hands the signed-in identity to the script store (Story 49-3). Renders nothing and
 * sits inside `AuthProvider`, so the preference applies on every route, not only `/settings`.
 */
import { useEffect } from "react";
import { useAuth } from "features/auth";
import { GUEST_SCRIPT_OWNER, useScriptStore } from "shared/store";

export function ScriptPreferenceSync() {
  const { user, isLoading } = useAuth();
  const identify = useScriptStore((state) => state.identify);
  const userId = user?.id;

  useEffect(() => {
    if (!isLoading) identify(userId ?? GUEST_SCRIPT_OWNER);
  }, [userId, isLoading, identify]);

  return null;
}
