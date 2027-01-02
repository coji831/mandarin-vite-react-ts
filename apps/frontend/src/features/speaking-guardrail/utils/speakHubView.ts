/**
 * @file utils/speakHubView.ts
 * @description Which body the speaking hub shows (Epic 56 Story 56-4). A guest makes no request, so is always ready.
 *   A status already read stays on screen; without one, offline wins over loading and over a failed load.
 */
export type SpeakHubViewName = "loading" | "offline" | "error" | "ready";

export function speakHubView(input: {
  isGuest: boolean;
  hasStatus: boolean;
  isLoading: boolean;
  hasError: boolean;
  online: boolean;
}): SpeakHubViewName {
  if (input.isGuest || input.hasStatus) return "ready";
  if (!input.online) return "offline";
  if (input.hasError && !input.isLoading) return "error";
  return "loading";
}
