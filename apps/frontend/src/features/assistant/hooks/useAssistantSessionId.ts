/**
 * @file features/assistant/hooks/useAssistantSessionId.ts
 * @description Stable conversation id for one assistant page mount. Random once, on the first render; a new
 * mount (a new visit) gets a new id. Story 43-08.
 */
import { useState } from "react";

export function useAssistantSessionId(): string {
  const [sessionId] = useState(() => crypto.randomUUID());
  return sessionId;
}
