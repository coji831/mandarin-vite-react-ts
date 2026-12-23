/**
 * @file apps/frontend/src/shared/store/scriptStore.ts
 * @description The display script (simplified or traditional) and the lazily loaded script map
 * (Story 49-3).
 *
 * `shared/` cannot read auth, so the identity is handed in through `identify`. A guest's choice lives
 * in `sessionStorage` and sends no request. A registered learner's choice is stored by the server;
 * `sessionStorage` caches `{ owner, script }`, and a different owner always starts at simplified.
 */
import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { ScriptPreference } from "@mandarin/shared-types";
import type { ScriptMap } from "../script/convert";
import { loadScriptMap } from "../script/loadScriptMap";
import { fetchScriptPreference, putScriptPreference } from "../services/scriptPreferenceService";

export const GUEST_SCRIPT_OWNER = "guest";
export const SCRIPT_CACHE_KEY = "mandarin:scriptPreference";

export type ScriptMapStatus = "idle" | "loading" | "ready" | "failed";

export interface ScriptState {
  script: ScriptPreference;
  /** `guest`, a user id, or null while the identity is unknown. */
  owner: string | null;
  isLoading: boolean;
  isSaving: boolean;
  loadFailed: boolean;
  saveFailed: boolean;
  map: ScriptMap | null;
  mapStatus: ScriptMapStatus;

  /** Call on every identity change; repeating the current owner does nothing. */
  identify: (owner: string) => void;
  setScript: (script: ScriptPreference) => Promise<void>;
  retryLoad: () => Promise<void>;
  loadMap: () => Promise<void>;
  reset: () => void;
}

const INITIAL = {
  script: "simplified",
  owner: null,
  isLoading: false,
  isSaving: false,
  loadFailed: false,
  saveFailed: false,
  map: null,
  mapStatus: "idle",
} as const;

function readCache(owner: string): ScriptPreference {
  try {
    const cached = JSON.parse(sessionStorage.getItem(SCRIPT_CACHE_KEY) ?? "null") as {
      owner?: unknown;
      script?: unknown;
    } | null;
    return cached?.owner === owner && cached.script === "traditional"
      ? "traditional"
      : "simplified";
  } catch {
    return "simplified";
  }
}

function writeCache(owner: string, script: ScriptPreference): void {
  try {
    sessionStorage.setItem(SCRIPT_CACHE_KEY, JSON.stringify({ owner, script }));
  } catch {
    // Storage can be blocked or full; the choice then lasts until the page is reloaded.
  }
}

export const useScriptStore = create<ScriptState>()(
  devtools(
    (set, get) => {
      // Bumped on every identity change, so a late response for the previous owner is dropped.
      let generation = 0;

      const apply = (script: ScriptPreference) => {
        const { owner, loadMap } = get();
        set({ script });
        if (owner !== null) writeCache(owner, script);
        if (script === "traditional") void loadMap();
      };

      const fetchPreference = async () => {
        const issued = generation;
        set({ isLoading: true, loadFailed: false });
        try {
          const script = await fetchScriptPreference();
          if (issued !== generation) return;
          apply(script);
          set({ isLoading: false });
        } catch {
          if (issued === generation) set({ isLoading: false, loadFailed: true });
        }
      };

      return {
        ...INITIAL,

        identify: (owner) => {
          if (owner === get().owner) return;
          generation += 1;
          set({ owner, isLoading: false, isSaving: false, loadFailed: false, saveFailed: false });
          apply(readCache(owner));
          if (owner !== GUEST_SCRIPT_OWNER) void fetchPreference();
        },

        setScript: async (next) => {
          const { owner, script: previous, isLoading, isSaving, loadFailed } = get();
          if (owner === null || isLoading || isSaving || loadFailed) return;
          set({ saveFailed: false });
          apply(next);
          if (owner === GUEST_SCRIPT_OWNER) return;
          const issued = generation;
          set({ isSaving: true });
          try {
            const saved = await putScriptPreference(next);
            if (issued !== generation) return;
            apply(saved);
            set({ isSaving: false });
          } catch {
            if (issued !== generation) return;
            apply(previous);
            set({ isSaving: false, saveFailed: true });
          }
        },

        retryLoad: async () => {
          const { owner, isLoading } = get();
          if (owner === null || owner === GUEST_SCRIPT_OWNER || isLoading) return;
          await fetchPreference();
        },

        loadMap: async () => {
          const { mapStatus } = get();
          if (mapStatus === "loading" || mapStatus === "ready") return;
          set({ mapStatus: "loading" });
          try {
            set({ map: await loadScriptMap(), mapStatus: "ready" });
          } catch {
            set({ mapStatus: "failed" });
          }
        },

        reset: () => {
          generation += 1;
          set({ ...INITIAL });
        },
      };
    },
    { name: "script-store" },
  ),
);
