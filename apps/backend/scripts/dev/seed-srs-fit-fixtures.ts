/**
 * @file apps/backend/scripts/dev/seed-srs-fit-fixtures.ts
 * @description Seeds one fixture user with review_rating ActivityEvent rows above the SRS fitting
 *   floor, so `fit-srs-params` produces a `source = 'fitted'` UserSrsParams row (Epic 45 / Story
 *   45-G4). Run only against the disposable database through `db:test:run`, which sets
 *   DATABASE_URL to TEST_DATABASE_URL. Re-running replaces the fixture user's events and fit state.
 *
 * Shape: 1200 cards x 2 reviews = 2400 events (the floor is MIN_REVIEWS_FOR_FIT, 2000). Every row
 *   passes `parseActivityEvent`, the schema the write path enforces. Timestamps sit in the
 *   2026-12-01..2026-12-21 window, which the ActivityEvent December 2026 partition covers and which
 *   is before the run date.
 *
 * Usage (apps/backend):
 *   npm run db:test:run -- scripts/dev/seed-srs-fit-fixtures.ts
 */
import { prisma } from "../client.js";
import { parseActivityEvent } from "../../src/modules/activity/schemas/activity-event.schema.js";
import {
  MIN_REVIEWS_FOR_FIT,
  REVIEW_RATING_EVENT,
} from "../../src/modules/review/services/srs-fitting.js";

/** Fixed id so the fit batch and the verification query refer to the same user. */
const SRS_FIT_FIXTURE_USER_ID = "srs-fit-fixture-user";

const CARD_COUNT = 1200;
const REVIEWS_PER_CARD = 2;
/** Product grades only: the fitter maps again, good and easy. */
const RATINGS = ["again", "good", "easy"] as const;
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
/** 2026-12-01T00:00:00Z: start of the December 2026 ActivityEvent partition. */
const WINDOW_START_MS = Date.UTC(2026, 11, 1);
/** 2026-12-21T23:59:59Z: last instant inside the window, before the run date. */
const WINDOW_END_MS = Date.UTC(2026, 11, 21, 23, 59, 59);
const INSERT_CHUNK = 500;

interface FixtureRow {
  type: string;
  userId: string;
  payload: object;
  createdAt: Date;
}

/** Build the fixture rows. Pure: no I/O, so the shape is checked before any write. */
function buildSrsFitFixtureRows(userId: string, runTag: string): FixtureRow[] {
  const rows: FixtureRow[] = [];
  for (let card = 0; card < CARD_COUNT; card += 1) {
    const first = (card * 13) % 10;
    const gap = 1 + (card % 9);
    const offsetsDays = [first, first + gap];
    const hourMs = ((card * 7) % 24) * HOUR_MS;
    for (let review = 0; review < REVIEWS_PER_CARD; review += 1) {
      const payload = {
        itemType: "radical",
        itemId: `fit-fixture-${runTag}-${card}`,
        rating: RATINGS[(card + review) % RATINGS.length],
      };
      const parsed = parseActivityEvent({ type: REVIEW_RATING_EVENT, payload });
      if (!parsed.success) {
        throw new Error(
          `Failed to build SRS fit fixtures: review_rating payload rejected by the activity schema for card ${card}`,
        );
      }
      const createdAt = new Date(WINDOW_START_MS + offsetsDays[review] * DAY_MS + hourMs);
      if (createdAt.getTime() < WINDOW_START_MS || createdAt.getTime() > WINDOW_END_MS) {
        throw new Error(
          `Failed to build SRS fit fixtures: createdAt for card ${card} falls outside the seed window`,
        );
      }
      rows.push({ type: REVIEW_RATING_EVENT, userId, payload, createdAt });
    }
  }
  return rows;
}

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "Failed to seed SRS fit fixtures: DATABASE_URL is not set in the process environment",
    );
  }

  const rows = buildSrsFitFixtureRows(SRS_FIT_FIXTURE_USER_ID, "v1");
  if (rows.length < MIN_REVIEWS_FOR_FIT) {
    throw new Error(
      `Failed to seed SRS fit fixtures: ${rows.length} rows is below the fit floor of ${MIN_REVIEWS_FOR_FIT}`,
    );
  }

  await prisma.user.upsert({
    where: { id: SRS_FIT_FIXTURE_USER_ID },
    update: {},
    create: {
      id: SRS_FIT_FIXTURE_USER_ID,
      email: "srs-fit-fixture@test.invalid",
      passwordHash: "fixture-not-a-credential",
    },
  });

  await prisma.userSrsParams.deleteMany({ where: { userId: SRS_FIT_FIXTURE_USER_ID } });
  await prisma.activityEvent.deleteMany({
    where: { userId: SRS_FIT_FIXTURE_USER_ID, type: REVIEW_RATING_EVENT },
  });

  for (let start = 0; start < rows.length; start += INSERT_CHUNK) {
    await prisma.activityEvent.createMany({ data: rows.slice(start, start + INSERT_CHUNK) });
  }

  const count = await prisma.activityEvent.count({
    where: { userId: SRS_FIT_FIXTURE_USER_ID, type: REVIEW_RATING_EVENT },
  });
  console.log(
    `seeded SRS fit fixtures: user ${SRS_FIT_FIXTURE_USER_ID}, review_rating events ${count} (floor ${MIN_REVIEWS_FOR_FIT})`,
  );
}

main()
  .catch((error: unknown) => {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Failed to seed SRS fit fixtures: ${reason}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
