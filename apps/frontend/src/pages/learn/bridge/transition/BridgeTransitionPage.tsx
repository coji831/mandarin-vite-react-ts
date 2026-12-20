/**
 * @file pages/learn/bridge/transition/BridgeTransitionPage.tsx
 * @description Thin route container for `/learn/bridge/transition` (Epic 41 / Story 41-8). The
 * wizard state lives in `features/bridge` (`useBridgeTransition`); the gap queue for step 2 lives in
 * `useBridgeQueue`. This page wires both to the presentational `TransitionWizard`. Unguarded: a
 * guest sees nothing (the wizard and the queue render null).
 */
import { TransitionWizard, useBridgeQueue, useBridgeTransition } from "features/bridge";

export function BridgeTransitionPage() {
  const transition = useBridgeTransition();
  const queue = useBridgeQueue();
  return (
    <TransitionWizard
      step={transition.step}
      confirmStatus={transition.confirmStatus}
      transition={transition.transition}
      replayed={transition.replayed}
      carryover={transition.carryover}
      queue={queue}
      handleContinue={transition.handleContinue}
      handleBack={transition.handleBack}
      handleConfirm={transition.handleConfirm}
    />
  );
}
