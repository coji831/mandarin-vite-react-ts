/**
 * Auth types for frontend
 */

export type User = {
  id: string;
  email: string;
  displayName: string | null;
  createdAt: string;
  updatedAt: string;
  /** Admin role flag. Sent by GET /v1/auth/me only; absent on login and register bodies. */
  isAdmin?: boolean;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export type LoginCredentials = {
  email: string;
  password: string;
};

export type RegisterData = {
  email: string;
  password: string;
  displayName?: string;
};

export type AuthResponse = {
  user: User;
  accessToken: string;
  refreshToken: string;
};

export type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  /** A signed-in session ended without the user signing out. */
  sessionExpired?: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  /** Resolves to the created account, so a caller can act on its id before the page changes (Epic 52 / 52-6). */
  register: (data: RegisterData) => Promise<User>;
  logout: () => Promise<void>;
  refreshTokens: () => Promise<string>;
};
