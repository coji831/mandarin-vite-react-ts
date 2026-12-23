/**
 * @file apps/backend/prisma/staging-seed-pii.ts
 * @description Epic 48 / Story 48-3: the staging seed PII assertion (pure, no DB).
 *
 * The seed's dev-only test users are declared here so that the seed and the seed PII test read the
 * same rows. `assertStagingSeedHasNoRawPii` inspects those rows and throws on any raw PII value.
 *
 * Field decision (recorded in story 48-3): the raw PII fields checked are `email` and `displayName`.
 *   - `email` is raw PII unless it is a synthetic address on a reserved test domain (RFC 2606:
 *     example.com/.org/.net, or a .test/.invalid/.example/.localhost name).
 *   - `displayName` is raw PII unless it is null or one of the declared synthetic labels.
 *   - `encryptedPiiProfile` is the encrypted column (`User.encrypted_pii_profile`). It is exempt from
 *     the raw check, and it does NOT excuse a raw value in `email` or `displayName`.
 *
 * Violation messages name the row index and the field only. They never echo the value.
 */

/** Fields the staging assertion checks for raw PII. */
export const RAW_PII_FIELDS = ["email", "displayName"] as const;
export type RawPiiField = (typeof RAW_PII_FIELDS)[number];

/** The encrypted profile column is the only place PII may live; it is exempt from the raw check. */
export const ENCRYPTED_PII_COLUMN = "encryptedPiiProfile" as const;

/** RFC 2606 reserved domains: no real mailbox can own these. */
const RESERVED_EMAIL_DOMAINS = ["example.com", "example.org", "example.net"] as const;
const RESERVED_EMAIL_TLDS = [".test", ".invalid", ".example", ".localhost"] as const;

/** Display names the staging seed is allowed to carry. Anything else is treated as raw PII. */
export const SYNTHETIC_DISPLAY_NAMES = ["Test User", "Demo User"] as const;

/** A seeded user row as the assertion sees it. Only the checked and encrypted fields are typed. */
export interface StagingSeedUserRow {
  email: string;
  displayName: string | null;
  encryptedPiiProfile?: string | null;
}

export interface RawPiiViolation {
  rowIndex: number;
  field: RawPiiField;
  reason: string;
}

/** The dev-only users the seed creates (`apps/backend/prisma/seed.ts`, step 26). */
export const TEST_SEED_USER: StagingSeedUserRow = {
  email: "test@example.com",
  displayName: "Test User",
};
export const DEMO_SEED_USER: StagingSeedUserRow = {
  email: "demo@example.com",
  displayName: "Demo User",
};
export const STAGING_SEED_USERS: readonly StagingSeedUserRow[] = [TEST_SEED_USER, DEMO_SEED_USER];

function isSyntheticEmail(email: string): boolean {
  const at = email.lastIndexOf("@");
  if (at <= 0 || at === email.length - 1) return false;
  const domain = email.slice(at + 1).toLowerCase();
  if ((RESERVED_EMAIL_DOMAINS as readonly string[]).includes(domain)) return true;
  return RESERVED_EMAIL_TLDS.some((tld) => domain.endsWith(tld));
}

function isSyntheticDisplayName(displayName: string | null): boolean {
  if (displayName === null) return true;
  return (SYNTHETIC_DISPLAY_NAMES as readonly string[]).includes(displayName);
}

/**
 * Return every raw PII value found in the rows, outside the encrypted column.
 * An empty array means the rows carry zero raw PII.
 */
export function findRawPiiViolations(rows: readonly StagingSeedUserRow[]): RawPiiViolation[] {
  const violations: RawPiiViolation[] = [];
  rows.forEach((row, rowIndex) => {
    if (!isSyntheticEmail(row.email)) {
      violations.push({
        rowIndex,
        field: "email",
        reason: "email is not a synthetic address on a reserved test domain",
      });
    }
    if (!isSyntheticDisplayName(row.displayName)) {
      violations.push({
        rowIndex,
        field: "displayName",
        reason: "displayName is not a declared synthetic label",
      });
    }
  });
  return violations;
}

/**
 * Throw when any seeded row carries a raw PII value. Called at staging seed time, before any upsert.
 * The error names the rows and fields only; it never includes a value.
 */
export function assertStagingSeedHasNoRawPii(rows: readonly StagingSeedUserRow[]): void {
  const violations = findRawPiiViolations(rows);
  if (violations.length === 0) return;
  const detail = violations
    .map((v) => `row ${v.rowIndex} field ${v.field} (${v.reason})`)
    .join("; ");
  throw new Error(
    `Failed to assert staging seed PII: ${violations.length} raw PII value(s) outside ${ENCRYPTED_PII_COLUMN}: ${detail}`,
  );
}
