/**
 * @file types/dailyPlan.ts
 * @description Closed state vocabulary for the dashboard daily-plan strip
 * (Epic 35 / Story 35-8). One source shared by the hook, the container, the
 * props-based view and the story states.
 *
 * - `loading`   — phase gate / queue request in flight (`aria-busy`).
 * - `populated` — `standard_hsk` or `fast_casual` queue with server bands and blocks.
 * - `no-track`  — `activeTrack: null` (no goal decision yet) → choose-track Empty.
 * - `gated`     — 403 `TONE_GATE_REQUIRED` → tone-gate Empty.
 * - `hidden`    — guest (strip not rendered).
 * - `error`     — any other failure → error Alert + retry.
 */
export type DailyPlanState = "loading" | "populated" | "no-track" | "gated" | "hidden" | "error";
