/**
 * @file features/made-for-you/types.ts
 * @description View states of the Made-for-You lesson (Epic 44 / Story 44-07). `idle` is the default before the first
 * build. `empty` is the STUDIED_SET_EMPTY refusal (the cold start), which offers no generate CTA. `offline` is a
 * derived state: the browser is offline, so no request is sent.
 */
export type MadeForYouStatus =
  "idle" | "loading" | "populated" | "empty" | "error" | "quota-exhausted" | "offline";
