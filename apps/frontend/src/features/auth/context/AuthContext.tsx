/**
 * AuthContext - Manages authentication state and operations
 * Provides user data, login, register, logout, and token refresh functionality
 *
 * Story 25-2 (guest identity lockstep): every identity transition evicts the
 * cached phase gate (`clearPhaseGateCache()` from `shared/services`) so a gate
 * cached for one identity is never served to the next person on a shared
 * device while a gate fetch is failing. The six transitions are login,
 * register, explicit logout, the api-client silent-401 logout callback,
 * boot-time refresh-failure cleanup, and refresh-cookie session restore. The
 * provider also runs the one-shot purge of pre-25-2 residue at boot.
 */

import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { API_CONFIG } from "config";
import { clearLogoutCallback, requestAccessToken, setLogoutCallback } from "services";
import { clearPhaseGateCache, purgeLegacyPhaseGateResidue } from "shared/services";
import type { AuthContextValue, LoginCredentials, RegisterData, User } from "../types";
import { authService } from "../services";
import { readAuthError } from "../utils/authErrors";
import { forgetSessionOwner, rememberSessionOwner, touchSessionOwner } from "../utils/sessionOwner";

export const AuthContext = createContext<AuthContextValue | null>(null);

const TOKEN_KEY = "accessToken";
const baseApiUrl = API_CONFIG.baseURL;

/**
 * Resolves the signed-in user after login/register. The login and register bodies
 * omit `isAdmin`; the profile read (`GET /auth/me`) carries it. If that read fails,
 * sign in with the body user and fail closed: `isAdmin` is explicitly `false`.
 */
function resolveSignedInUser(bodyUser: Omit<User, "isAdmin">): Promise<User> {
  return authService.getCurrentUser().catch(() => ({ ...bodyUser, isAdmin: false }));
}

// Helper to decode JWT and check if expired
function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    const expiryTime = payload.exp * 1000; // Convert to milliseconds
    const now = Date.now();
    // Consider token expired 30 seconds before actual expiry (buffer)
    return expiryTime - 30000 < now;
  } catch {
    return true; // Invalid token format, consider expired
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  useEffect(() => {
    if (user) rememberSessionOwner(user.id);
  }, [user]);
  // True while this browser believes it is signed in: a stored token or a user.
  // A guest's failed boot refresh must not read as an expired session.
  const hadSessionRef = useRef(!!localStorage.getItem(TOKEN_KEY));

  const refreshTokens = useCallback(async () => {
    // Delegate to the shared single-flight refresh (`requestAccessToken` in
    // axiosClient) so bootstrap, the axios interceptor, and background refresh
    // all share ONE in-flight promise. The backend ROTATES (revokes) the
    // refresh cookie on every use, so two concurrent refreshes with the same
    // cookie would otherwise fail 401 INVALID_TOKEN and wrongly log the user
    // out (F4).
    //
    // Failure side effects (localStorage token removal + setUser(null) via the
    // registered logout callback) happen exactly once inside
    // requestAccessToken — never duplicated here.
    return requestAccessToken();
  }, []);

  // Check for existing session on mount
  useEffect(() => {
    let isMounted = true; // Prevent state updates after unmount (React Strict Mode)

    const initAuth = async () => {
      // One-shot: destroy any `phaseGate:user` residue written by a pre-25-2
      // build (that cache was never evicted, so it may belong to someone else).
      purgeLegacyPhaseGateResidue();

      const accessToken = localStorage.getItem(TOKEN_KEY);

      // If no access token, try to refresh using httpOnly cookie.
      // The shared single-flight dedupe collapses StrictMode's double-mount
      // into ONE /auth/refresh (guest: single non-fatal 400 MISSING_TOKEN).
      if (!accessToken) {
        try {
          const newToken = await refreshTokens();
          if (newToken && isMounted) {
            // Successfully refreshed, fetch user with new token
            const user = await authService.getCurrentUser();
            if (isMounted) {
              setUser(user);
              hadSessionRef.current = true;
              // Refresh-cookie restore is an identity transition (the earlier
              // `phaseGate:user` may belong to a different person) — evict it
              // before `usePhaseGate` re-fetches with the restored token.
              clearPhaseGateCache();
            }
          }
        } catch {
          // Initial refresh failed — handled by isLoading=false below
        } finally {
          if (isMounted) {
            setIsLoading(false);
          }
        }
        return;
      }

      try {
        // Fetch current user with the stored token. The axios response
        // interceptor transparently refreshes + retries once on 401 / 403
        // INVALID_TOKEN (expired/tampered), reusing the shared single-flight
        // refresh — so a resolution here means the session was restored (F4).
        const user = await authService.getCurrentUser();
        if (isMounted) {
          setUser(user);
          hadSessionRef.current = true;
        }
      } catch {
        // A refused session was already cleared by the shared refresh (via the
        // logout callback). Any other failure says nothing about the session,
        // so the token stays for the next try; only the gate cache goes.
        clearPhaseGateCache();
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initAuth();

    return () => {
      isMounted = false; // Cleanup: prevent state updates after unmount
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty deps - refreshTokens is stable (useCallback)

  // Background token refresh: check every 5 minutes and refresh if needed
  useEffect(() => {
    if (!user) return; // Only run when authenticated

    const REFRESH_CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutes

    const intervalId = setInterval(async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token && isTokenExpired(token)) {
        try {
          await refreshTokens();
        } catch {
          // Background refresh failed — will retry next interval
        }
      }
      // A valid access token means the session is live, whoever renewed it: a
      // tab left open must not let its owner lapse.
      const current = localStorage.getItem(TOKEN_KEY);
      if (current && !isTokenExpired(current)) touchSessionOwner();
    }, REFRESH_CHECK_INTERVAL);

    return () => clearInterval(intervalId);
  }, [user, refreshTokens]);

  // Register logout callback for apiClient (Story 14.3)
  useEffect(() => {
    const handleApiClientLogout = () => {
      // Silent 401 logout (refresh token expired/revoked) is an identity
      // transition too — drop the previous identity's cached gate.
      localStorage.removeItem(TOKEN_KEY);
      clearPhaseGateCache();
      setUser(null);
      // A refused refresh also answers every signed-out page load; only a
      // session this browser still held has ended here.
      if (hadSessionRef.current) {
        hadSessionRef.current = false;
        setSessionExpired(true);
        touchSessionOwner();
      }
    };

    setLogoutCallback(handleApiClientLogout);

    return () => clearLogoutCallback();
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    setIsLoading(true);
    try {
      const response = await fetch(baseApiUrl + ROUTE_PATTERNS.authLogin, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
        credentials: "include", // Include httpOnly cookies
      });

      if (!response.ok) {
        throw await readAuthError(response, "Login failed");
      }

      const data = await response.json();
      const { user: userData, accessToken } = data.data;

      localStorage.setItem(TOKEN_KEY, accessToken);
      // Identity transition (possibly A → B without a logout): evict the gate
      // cache BEFORE `setUser` so `usePhaseGate`'s refetch can never fall back
      // to the previous identity's cached gate.
      clearPhaseGateCache();
      setUser(await resolveSignedInUser(userData));
      hadSessionRef.current = true;
      setSessionExpired(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (data: RegisterData) => {
    setIsLoading(true);
    try {
      const response = await fetch(baseApiUrl + ROUTE_PATTERNS.authRegister, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include", // Include httpOnly cookies
      });

      if (!response.ok) {
        throw await readAuthError(response, "Registration failed");
      }

      const responseData = await response.json();
      const { user: userData, accessToken } = responseData.data;

      localStorage.setItem(TOKEN_KEY, accessToken);
      // guest → user: evict BOTH buckets (the guest gate must not survive the
      // sign-up) before `setUser` triggers `usePhaseGate`'s refetch.
      clearPhaseGateCache();
      const created = await resolveSignedInUser(userData);
      setUser(created);
      hadSessionRef.current = true;
      setSessionExpired(false);
      return created;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await fetch(baseApiUrl + ROUTE_PATTERNS.authLogout, {
        method: "POST",
        credentials: "include", // Send httpOnly cookie
      });
    } catch {
      // Logout failed — still clear local state
    } finally {
      // The leak path (Story 25-2): without this eviction, user A's
      // `phaseGate:user` would answer user B's failing gate fetch on the same
      // device. Evict before `setUser` triggers `usePhaseGate`'s refetch.
      localStorage.removeItem(TOKEN_KEY);
      clearPhaseGateCache();
      setUser(null);
      hadSessionRef.current = false;
      forgetSessionOwner();
      setSessionExpired(false);
      setIsLoading(false);
    }
  }, []);

  const value: AuthContextValue = {
    user,
    isLoading,
    isAuthenticated: !!user,
    sessionExpired,
    login,
    register,
    logout,
    refreshTokens,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
