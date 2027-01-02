/**
 * @file utils/sessionOwner.ts
 * @description Who this browser was last signed in as (user id only), so work done after a session ends on its own
 *   can be kept for that learner, across a reload. A deliberate sign-out forgets it, in every tab. It lapses after
 *   the refresh token's life, which limits what a later visitor on a shared device can add to it.
 */
const STORAGE_KEY = "auth.sessionOwner";
const LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

function read(): { id: string; at: number } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as { id: string; at: number }) : null;
  } catch {
    return null;
  }
}

export function rememberSessionOwner(id: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ id, at: Date.now() }));
  } catch {
    // Storage blocked: work after an expiry is treated as a guest's.
  }
}

/** Restart the lifetime when the session ends; never brings back an owner that another tab signed out. */
export function touchSessionOwner(): void {
  const owner = read();
  if (owner) rememberSessionOwner(owner.id);
}

export function forgetSessionOwner(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to forget.
  }
}

/** The signed-out learner whose session ended on its own; null for a guest. */
export function readSessionOwner(): string | null {
  const owner = read();
  return owner && Date.now() - owner.at < LIFETIME_MS ? owner.id : null;
}
