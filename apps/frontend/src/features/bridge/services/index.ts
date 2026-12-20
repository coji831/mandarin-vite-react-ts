/**
 * @file services/index.ts
 * @description Barrel exports for bridge feature services (re-exports only).
 */
export {
  completeBridgeItem,
  confirmBridgeTransition,
  fetchBridgeQueue,
  fetchCarryover,
  isBridgeTierLocked,
} from "./bridgeService";
