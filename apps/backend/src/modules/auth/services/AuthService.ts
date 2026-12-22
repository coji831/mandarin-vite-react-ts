/**
 * @file apps/backend/src/modules/auth/services/AuthService.ts
 * @description Core authentication service with business logic
 *
 * Clean architecture implementation:
 * - Depends on IAuthRepository (data access)
 * - Depends on JwtService (token operations)
 * - Depends on PasswordService (password hashing/validation)
 * - No direct Prisma or bcrypt imports
 * - Pure business logic for registration, login, token management
 */

import type { User, Session } from "@prisma/client";
import { createLogger } from "../../../shared/utils/logger.js";
import type { ActivityService } from "../../activity/index.js";
import type {
  TokenPair,
  AuthResult,
  SanitizedUser,
  IJwtService,
  IPasswordService,
} from "../types/auth.js";

const logger = createLogger("AuthService");

/**
 * Repository interface consumed by AuthService.
 */
interface IAuthRepository {
  findUserByEmail(email: string): Promise<User | null>;
  findUserById(id: string): Promise<User | null>;
  createUser(data: Record<string, unknown>): Promise<User>;
  findSessionByToken(refreshToken: string): Promise<Session | null>;
  createSession(data: Record<string, unknown>): Promise<Session>;
  deleteSession(id: string): Promise<void>;
  deleteSessionsByToken(refreshToken: string): Promise<void>;
}

export class AuthService {
  private repository: IAuthRepository;
  private jwtService: IJwtService;
  private passwordService: IPasswordService;
  private activityService: ActivityService;

  constructor(
    authRepository: IAuthRepository,
    jwtService: IJwtService,
    passwordService: IPasswordService,
    activityService: ActivityService,
  ) {
    this.repository = authRepository;
    this.jwtService = jwtService;
    this.passwordService = passwordService;
    this.activityService = activityService;
  }

  /**
   * Register a new user
   * @param email - User email
   * @param password - Plain text password
   * @param displayName - Optional display name
   */
  async register(email: string, password: string, displayName?: string): Promise<AuthResult> {
    // Validate password strength (business rule)
    this.passwordService.validatePassword(password);

    // Check if user exists (business rule)
    const existingUser = await this.repository.findUserByEmail(email);
    if (existingUser) {
      throw new Error("User already exists");
    }

    // Hash password and create user
    const passwordHash = await this.passwordService.hashPassword(password);
    const user = await this.repository.createUser({ email, passwordHash, displayName });

    // Epic 32 / Story 32-5: account_registered — synchronous fire-and-forget
    // after the user row is persisted. Base-only payload (no PII; the timestamp
    // is the ActivityEvent record's server `createdAt`). A telemetry failure
    // must never fail registration.
    try {
      this.activityService.record(user.id, { type: "account_registered", payload: {} });
    } catch (err) {
      logger.warn("Failed to record account_registered activity event", err);
    }

    // Generate tokens
    const tokens = await this.generateTokens(user.id, user.isAdmin);

    return { user: this.sanitizeUser(user), tokens };
  }

  /**
   * Login existing user
   * @param email - User email
   * @param password - Plain text password
   */
  async login(email: string, password: string): Promise<AuthResult> {
    const user = await this.repository.findUserByEmail(email);
    if (!user || user.deletedAt) {
      throw new Error("Invalid credentials");
    }

    const validPassword = await this.passwordService.comparePassword(password, user.passwordHash);
    if (!validPassword) {
      throw new Error("Invalid credentials");
    }

    const tokens = await this.generateTokens(user.id, user.isAdmin);
    return { user: this.sanitizeUser(user), tokens };
  }

  /**
   * Refresh access token using valid refresh token
   * @param refreshToken - Current refresh token
   */
  async refresh(refreshToken: string): Promise<TokenPair> {
    try {
      const payload = this.jwtService.verifyRefreshToken(refreshToken);

      // Verify refresh token exists in database
      const session = await this.repository.findSessionByToken(refreshToken);

      if (!session || session.expiresAt < new Date()) {
        throw new Error("Invalid refresh token");
      }

      // Generate new tokens
      // Re-read the role on refresh so a revoked or soft-deleted admin does not keep the claim.
      const user = await this.repository.findUserById(payload.userId);
      const isAdmin = user?.isAdmin === true && !user.deletedAt;
      const tokens = await this.generateTokens(payload.userId, isAdmin);

      // Delete old session (token rotation)
      await this.repository.deleteSession(session.id);

      return tokens;
    } catch {
      throw new Error("Invalid refresh token");
    }
  }

  /**
   * Logout user by invalidating refresh token
   * @param refreshToken - Refresh token to invalidate
   */
  async logout(refreshToken: string): Promise<void> {
    await this.repository.deleteSessionsByToken(refreshToken);
  }

  /**
   * Generate JWT access and refresh tokens
   * @private
   * @param userId - User ID
   * @param isAdmin - Admin role flag carried in the access token (default false)
   */
  private async generateTokens(userId: string, isAdmin: boolean = false): Promise<TokenPair> {
    const accessToken = this.jwtService.generateAccessToken(userId, isAdmin);
    const refreshToken = this.jwtService.generateRefreshToken(userId);

    // Store refresh token in database
    await this.repository.createSession({
      userId,
      refreshToken,
      expiresAt: this.jwtService.getRefreshTokenExpiration(),
    });

    return { accessToken, refreshToken };
  }

  /**
   * Get user by ID (sanitized, excludes sensitive fields)
   * @param userId - User ID
   */
  async getUserById(userId: string): Promise<SanitizedUser | null> {
    const user = await this.repository.findUserById(userId);
    return user ? this.sanitizeUser(user) : null;
  }

  /**
   * Get the current user's profile for `GET /me`: the sanitized user plus the `isAdmin` role flag.
   * Login and register bodies never carry `isAdmin`; only the authenticated profile read exposes it.
   * @param userId - User ID from the verified access token
   */
  async getProfileWithRole(userId: string): Promise<(SanitizedUser & { isAdmin: boolean }) | null> {
    const user = await this.repository.findUserById(userId);
    return user ? { ...this.sanitizeUser(user), isAdmin: user.isAdmin } : null;
  }

  /**
   * Get raw user by ID (includes all Prisma fields)
   * @param userId - User ID
   */
  async getUser(userId: string): Promise<User | null> {
    return this.repository.findUserById(userId);
  }

  /**
   * Remove sensitive fields from user object (business logic). The admin claim travels only in the
   * access token, so `isAdmin` is stripped from the response body as well.
   * @private
   * @param user - User object from database
   */
  private sanitizeUser(user: User): SanitizedUser {
    const { passwordHash: _pw, deletedAt: _da, isAdmin: _ia, ...sanitized } = user;
    return sanitized;
  }
}
