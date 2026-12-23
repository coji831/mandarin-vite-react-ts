/**
 * @file hooks/useBridgeTransition.ts
 * @description Transition wizard state (Epic 41 / Story 41-8).
 *
 * Owns the four-step machine (review carryover -> residual by tier -> confirm daily cap -> result),
 * the confirm request state and the `Idempotency-Key`. The key is created once, on the first confirm
 * attempt, and kept for the life of this wizard instance: a failed confirm is never re-sent without
 * it, and a retry from the `pending` state reuses it. The hook holds no HTTP; it calls
 * `bridgeService` only. Carryover data comes from `useCarryover`.
 */
import { useCallback, useReducer, useRef } from "react";
import { useCarryover, type UseCarryoverResult } from "./useCarryover";
import { confirmBridgeTransition, isBridgeNotFastCasual } from "../services";
import type { BridgeTransition, ConfirmStatus, TransitionStep } from "../types";

export interface TransitionState {
  step: TransitionStep;
  confirmStatus: ConfirmStatus;
  transition: BridgeTransition | null;
  replayed: boolean;
}

type TransitionAction =
  | { type: "next" }
  | { type: "back" }
  | { type: "submitStart" }
  | { type: "submitSuccess"; transition: BridgeTransition | null; replayed: boolean }
  | { type: "submitFailure" }
  | { type: "submitRefused" };

const INITIAL_STATE: TransitionState = {
  step: 1,
  confirmStatus: "idle",
  transition: null,
  replayed: false,
};

/** `confirmed` and `refused` end the switch: no further confirm, no back. */
function isTerminal(status: ConfirmStatus): boolean {
  return status === "confirmed" || status === "refused";
}

function clampStep(step: number): TransitionStep {
  if (step <= 1) return 1;
  if (step >= 4) return 4;
  return step as TransitionStep;
}

export function transitionReducer(
  state: TransitionState,
  action: TransitionAction,
): TransitionState {
  switch (action.type) {
    case "next":
      // Step 3 advances only through a confirmed submit, never by Continue.
      if (state.step === 3 || state.step === 4) return state;
      return { ...state, step: clampStep(state.step + 1) };
    case "back":
      // Once confirmed, the switch is final; once refused, it is terminal. Neither can return to the
      // cap step, where a retry would be offered.
      if (state.step === 1 || isTerminal(state.confirmStatus)) return state;
      return { ...state, step: clampStep(state.step - 1), confirmStatus: "idle" };
    case "submitStart":
      return { ...state, confirmStatus: "submitting" };
    case "submitSuccess":
      return {
        ...state,
        step: 4,
        confirmStatus: "confirmed",
        transition: action.transition,
        replayed: action.replayed,
      };
    case "submitFailure":
      return { ...state, confirmStatus: "pending" };
    case "submitRefused":
      return { ...state, confirmStatus: "refused" };
    default:
      return state;
  }
}

export interface UseBridgeTransitionResult extends TransitionState {
  carryover: UseCarryoverResult;
  /** Advance from steps 1 and 2. */
  handleContinue: () => void;
  /** Return to the previous step (not available after confirm). */
  handleBack: () => void;
  /**
   * Confirm the switch on step 3, or retry from `pending` with the same key. A `refused` switch is
   * terminal and never sent again.
   */
  handleConfirm: () => void;
}

export function useBridgeTransition(): UseBridgeTransitionResult {
  const carryover = useCarryover();
  const [state, dispatch] = useReducer(transitionReducer, INITIAL_STATE);
  const keyRef = useRef<string | null>(null);

  const handleContinue = useCallback(() => dispatch({ type: "next" }), []);
  const handleBack = useCallback(() => dispatch({ type: "back" }), []);

  const handleConfirm = useCallback(() => {
    if (state.confirmStatus === "submitting" || isTerminal(state.confirmStatus)) return;
    if (keyRef.current === null) keyRef.current = crypto.randomUUID();
    dispatch({ type: "submitStart" });
    confirmBridgeTransition(keyRef.current).then(
      (response) =>
        dispatch({
          type: "submitSuccess",
          transition: response.transition,
          replayed: response.replayed,
        }),
      (error: unknown) =>
        // A 409 refusal is terminal; no response, a timeout or a 5xx stays retryable with the same key.
        dispatch({ type: isBridgeNotFastCasual(error) ? "submitRefused" : "submitFailure" }),
    );
  }, [state.confirmStatus]);

  return { ...state, carryover, handleContinue, handleBack, handleConfirm };
}
