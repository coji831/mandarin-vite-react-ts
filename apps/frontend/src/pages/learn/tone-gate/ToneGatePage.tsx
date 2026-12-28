/**
 * @file pages/learn/tone-gate/ToneGatePage.tsx
 * @description Thin route container for `/start/tone` (Epic 52 / Story 52-3). The route is the listening practice, the
 *   tone step: intro frames, then 20 pairs from `GET /v1/tone-gate/drills`. The practice and its state live in
 *   `features/first-visit`. The spoken tone check (Epic 31) is no longer routed; its code stays in `features/tone-gate`.
 *
 * Guests are sent to `/` by `RegisteredOnlyRoute` in `router/LearnRoutes.tsx`.
 */
import { ListeningPractice } from "features/first-visit";

export function ToneGatePage() {
  return <ListeningPractice />;
}
