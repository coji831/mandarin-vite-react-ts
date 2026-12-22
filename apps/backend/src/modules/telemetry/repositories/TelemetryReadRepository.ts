/**
 * @file apps/backend/src/modules/telemetry/repositories/TelemetryReadRepository.ts
 * @description Epic 47 / Story 47-3: read-only Prisma adapters over `ActivityEvent` and
 *   `PathTransitionEvent`. Every KPI reads through these methods, so the registered-only rule
 *   and the time-window rule live in one place.
 *
 *   Read only: this class issues `SELECT` statements and nothing else. It never writes, and the
 *   write path stays in `ActivityEventRepository` (Epic 32).
 *
 *   Guest exclusion (AC3, T12): guest activity is keyed by a server-derived guest hash, never by a
 *   `User.id`, and no guest row exists without consent. Every read therefore joins to `"User"` and
 *   keeps only rows whose `userId` (or `user_id`) is a registered user. A guest key never matches a
 *   `User` row, so guest rows never enter a number.
 *
 *   Event names: `ActivityEvent` reads accept only members of `ACTIVITY_EVENT_TYPES`. Names outside
 *   the union, including the two names withdrawn by Epic 47 (story 47-2 asserts they appear in no
 *   telemetry source), are rejected before any query runs.
 *
 *   Windows are half-open `[from, to)` on the row timestamp (`createdAt` for ActivityEvent,
 *   `triggered_at` for PathTransitionEvent).
 */

import { Prisma, type PrismaClient } from "@prisma/client";
import { ACTIVITY_EVENT_TYPES, type ActivityEventType } from "@mandarin/shared-types";
import { prisma as sharedPrisma } from "../../../shared/infrastructure/database/client.js";

/** Half-open time window `[from, to)`. */
export interface TelemetryWindow {
  from: Date;
  to: Date;
}

/**
 * Who a read is scoped to: `all` is the registered-learner aggregate (the admin KPI read); `user`
 * is one learner. The scope is always stated, so an absent identity can never silently widen a
 * read into every learner's rows.
 */
export type TelemetryReadScope = { kind: "all" } | { kind: "user"; userId: string };

/** Query for `ActivityEvent` rows. `window` and `scope` are required; `types` is an optional filter. */
export interface ActivityEventReadQuery {
  window: TelemetryWindow;
  scope: TelemetryReadScope;
  types?: readonly ActivityEventType[];
}

/** Query for `PathTransitionEvent` rows. `window` and `scope` are required. */
export interface PathTransitionReadQuery {
  window: TelemetryWindow;
  scope: TelemetryReadScope;
}

/** One `ActivityEvent` row as the telemetry metrics read it. */
export interface ActivityEventReadRow {
  id: string;
  type: ActivityEventType;
  userId: string;
  payload: unknown;
  createdAt: Date;
}

/** One `PathTransitionEvent` row as the telemetry metrics read it. */
export interface PathTransitionReadRow {
  transitionId: string;
  userId: string;
  fromTrack: string;
  toTrack: string;
  targetHskLevel: number;
  triggeredAt: Date;
  confirmedAt: Date | null;
}

interface ActivityEventRawRow {
  id: string;
  type: string;
  userId: string;
  payload: unknown;
  createdAt: Date;
}

interface PathTransitionRawRow {
  transition_id: string;
  user_id: string;
  from_track: string;
  to_track: string;
  target_hsk_level: number;
  triggered_at: Date;
  confirmed_at: Date | null;
}

const ACTIVITY_EVENT_TYPE_SET: ReadonlySet<string> = new Set<string>(ACTIVITY_EVENT_TYPES);

/** Registered-only guard for `ActivityEvent` (alias `e`): guest keys never match a `User`. */
const REGISTERED_ACTIVITY_ROW = Prisma.sql`EXISTS (SELECT 1 FROM "User" u WHERE u."id" = e."userId")`;

/** Registered-only guard for `PathTransitionEvent` (alias `p`): guest keys never match a `User`. */
const REGISTERED_TRANSITION_ROW = Prisma.sql`EXISTS (SELECT 1 FROM "User" u WHERE u."id" = p."user_id")`;

function assertValidWindow(window: TelemetryWindow): void {
  const { from, to } = window;
  const valid =
    from instanceof Date &&
    to instanceof Date &&
    !Number.isNaN(from.getTime()) &&
    !Number.isNaN(to.getTime()) &&
    from.getTime() < to.getTime();
  if (!valid) {
    throw new Error("Failed to load telemetry events: window must be a valid range with from < to");
  }
}

function assertScope(scope: TelemetryReadScope): void {
  if (scope.kind === "user" && scope.userId.length === 0) {
    throw new Error("Failed to load telemetry events: userId must be a non-empty string");
  }
}

/**
 * Rejects any type name outside the `ACTIVITY_EVENT_TYPES` union. The check runs on raw strings,
 * because callers outside the type system can still pass arbitrary names at runtime.
 */
function assertKnownActivityEventTypes(types: readonly string[]): void {
  for (const type of types) {
    if (!ACTIVITY_EVENT_TYPE_SET.has(type)) {
      throw new Error(
        `Failed to load telemetry events: "${String(type)}" is not an ActivityEvent type`,
      );
    }
  }
}

function toActivityEventRow(row: ActivityEventRawRow): ActivityEventReadRow {
  return {
    id: row.id,
    type: row.type as ActivityEventType,
    userId: row.userId,
    payload: row.payload,
    createdAt: row.createdAt,
  };
}

function toPathTransitionRow(row: PathTransitionRawRow): PathTransitionReadRow {
  return {
    transitionId: row.transition_id,
    userId: row.user_id,
    fromTrack: row.from_track,
    toTrack: row.to_track,
    targetHskLevel: row.target_hsk_level,
    triggeredAt: row.triggered_at,
    confirmedAt: row.confirmed_at,
  };
}

export class TelemetryReadRepository {
  private readonly client: PrismaClient;

  constructor(client: PrismaClient = sharedPrisma) {
    this.client = client;
  }

  /**
   * Read registered learners' `ActivityEvent` rows in a window, oldest first.
   * - `types` omitted: every member of the union counts (week-2 retention reads "any event").
   * - `types` given: must be non-empty; an empty list returns `[]` without a query.
   * - `scope` `{ kind: "user" }`: only that learner's rows (a guest key returns `[]`).
   */
  async listActivityEvents(query: ActivityEventReadQuery): Promise<ActivityEventReadRow[]> {
    assertValidWindow(query.window);
    assertScope(query.scope);
    if (query.types !== undefined) {
      assertKnownActivityEventTypes(query.types);
      if (query.types.length === 0) return [];
    }

    const conditions: Prisma.Sql[] = [
      Prisma.sql`e."createdAt" >= ${query.window.from}`,
      Prisma.sql`e."createdAt" < ${query.window.to}`,
      REGISTERED_ACTIVITY_ROW,
    ];
    if (query.scope.kind === "user") {
      conditions.push(Prisma.sql`e."userId" = ${query.scope.userId}`);
    }
    if (query.types !== undefined) {
      conditions.push(Prisma.sql`e."type" IN (${Prisma.join([...query.types])})`);
    }

    const rows = await this.client.$queryRaw<ActivityEventRawRow[]>(Prisma.sql`
      SELECT e."id", e."type", e."userId", e."payload", e."createdAt"
      FROM "ActivityEvent" e
      WHERE ${Prisma.join(conditions, " AND ")}
      ORDER BY e."createdAt" ASC, e."id" ASC
    `);
    return (rows ?? []).map(toActivityEventRow);
  }

  /**
   * Read registered learners' `PathTransitionEvent` rows whose `triggered_at` falls in the window,
   * oldest first. Read only; no committed writer exists yet (Epic 41), so callers and tests use
   * fixture rows.
   */
  async listPathTransitions(query: PathTransitionReadQuery): Promise<PathTransitionReadRow[]> {
    assertValidWindow(query.window);
    assertScope(query.scope);

    const conditions: Prisma.Sql[] = [
      Prisma.sql`p."triggered_at" >= ${query.window.from}`,
      Prisma.sql`p."triggered_at" < ${query.window.to}`,
      REGISTERED_TRANSITION_ROW,
    ];
    if (query.scope.kind === "user") {
      conditions.push(Prisma.sql`p."user_id" = ${query.scope.userId}`);
    }

    const rows = await this.client.$queryRaw<PathTransitionRawRow[]>(Prisma.sql`
      SELECT p."transition_id", p."user_id", p."from_track", p."to_track",
             p."target_hsk_level", p."triggered_at", p."confirmed_at"
      FROM "PathTransitionEvent" p
      WHERE ${Prisma.join(conditions, " AND ")}
      ORDER BY p."triggered_at" ASC, p."transition_id" ASC
    `);
    return (rows ?? []).map(toPathTransitionRow);
  }
}
