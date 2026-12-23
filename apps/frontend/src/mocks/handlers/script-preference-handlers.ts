/**
 * @file mocks/handlers/script-preference-handlers.ts
 * @description MSW handlers for `/v1/preferences/script` (Story 49-3).
 */
import { http, HttpResponse, type HttpHandler } from "msw";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { ScriptPreference, ScriptPreferenceUpdate } from "@mandarin/shared-types";

export const SCRIPT_PREFERENCE_URL = `http://localhost:3001/api${ROUTE_PATTERNS.preferencesScript}`;

const envelope = (script: ScriptPreference) => ({ success: true, data: { script } });

export const scriptPreferenceHandlers = {
  get: (script: ScriptPreference = "simplified"): HttpHandler =>
    http.get(SCRIPT_PREFERENCE_URL, () => HttpResponse.json(envelope(script))),
  put: (): HttpHandler =>
    http.put(SCRIPT_PREFERENCE_URL, async ({ request }) => {
      const body = (await request.json()) as ScriptPreferenceUpdate;
      return HttpResponse.json(envelope(body.script));
    }),
};
