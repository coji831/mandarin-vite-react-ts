/**
 * @file apps/backend/src/modules/observability/observability.config.ts
 * @description DI token + settings shape for the Observability module
 * (Epic 33 / Story 33-4).
 *
 * Keeping the token in its own file avoids a module ⇄ controller import cycle.
 * The module's factory reads `config.observability` once at bootstrap; later
 * stories (33-5 alerting) extend this shape without touching the controller
 * wiring conventions.
 */

export interface ObservabilityConfig {
  /**
   * Bearer token guarding `GET /v1/metrics` (`METRICS_TOKEN`, no default).
   * `null` when unset/empty — the endpoint responds 404.
   */
  metricsToken: string | null;
}

export const OBSERVABILITY_CONFIG = "OBSERVABILITY_CONFIG" as const;
