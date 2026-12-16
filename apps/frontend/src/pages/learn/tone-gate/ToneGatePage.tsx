/**
 * @file pages/learn/tone-gate/ToneGatePage.tsx
 * @description Thin route container for `/learn/tone-gate` (Epic 31 Story
 * 31-8, moved Epic 29 Story 29-6). The wizard surface, state and services live
 * in `features/tone-gate`; this page is the route target AND the provider that
 * fills the step-3 recorder slot with 31-6's `PitchRecorder` through the thin
 * `PitchRecorderSlot` adapter (README Design note §4).
 *
 * No guard: the gate is reachable by guest and registered learners (Q10), and
 * the guest quota is enforced by the server, not a route guard.
 */
import { PitchRecorderSlot, ToneGateWizard } from "features/tone-gate";

export function ToneGatePage() {
  return <ToneGateWizard recorderSlot={PitchRecorderSlot} />;
}
