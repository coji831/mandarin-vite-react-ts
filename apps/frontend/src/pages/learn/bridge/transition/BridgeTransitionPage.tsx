/**
 * @file pages/learn/bridge/transition/BridgeTransitionPage.tsx
 * @description Thin route container for `/learn/bridge/transition` (Epic 41 / Story 41-8). The
 * wizard state lives in `features/bridge` (`useBridgeTransition`); this page wires it to the
 * presentational `TransitionWizard`. Unguarded: a guest sees nothing (the wizard renders null).
 */
import { TransitionWizard, useBridgeTransition } from "features/bridge";

export function BridgeTransitionPage() {
  const transition = useBridgeTransition();
  return (
    <TransitionWizard
      step={transition.step}
      confirmStatus={transition.confirmStatus}
      transition={transition.transition}
      replayed={transition.replayed}
      carryover={transition.carryover}
      handleContinue={transition.handleContinue}
      handleBack={transition.handleBack}
      handleConfirm={transition.handleConfirm}
    />
  );
}
