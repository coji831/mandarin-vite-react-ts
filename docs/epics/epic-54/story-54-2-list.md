# Story 54-2: Read list

**Status:** completed

## Requirement

**As a** learner, **I want** the texts at my level with how much I already know, **so that** I can pick one.

Replaces `ReaderLibrary` at `/read`.

### Acceptance criteria

- [x] Chips HSK 1-6, HSK 1 first; the choice survives a reload on the same device.
- [x] A signed-in learner sees "Title · N% known"; a guest sees the title only.
- [x] Unfinished texts come first, then by known share, highest first; a finished text says "Read".
- [x] A level with no text shows the empty notice; its button selects the nearest lower level that has one.
- [x] `GET /v1/readers/passages` returns `knownShare` and `completed` per text, with backend tests for a guest, a new account (0) and a learner with studied words.
- [x] The `/read/made-for-you` page and its route are removed; `/learn/made-for-you` redirects to `/read`. The content-plan strip's "Open Made for you" control opens `/read` (owner decision); see Not done.

### Screens

| Screen               | Controls (variant · text → target)                                                      | States                                                                      | Value sources            |
| -------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------ |
| `read`, `read-guest` | chips; `secondary` "Open" → reader; `secondary` "Practise typing Pinyin" → typing; Menu | ready                                                                       | `GET passages?hskLevel=` |
| `read-empty`         | `primary` "Show an easier level"                                                        | empty (not shown at HSK 1, which always has texts)                          | the same list, empty     |
| `read-loading`       | chips                                                                                   | loading                                                                     | —                        |
| `read-error`         | `primary` "Try again"                                                                   | error; offline says "You are offline. Texts load when you are back online." | query error              |

### Rules

- "N% known" is one rule: the share of Hanzi word tokens in `getStudiedSet` (epic 35), as the recommendation scorer counts. No fallback to the HSK level, so a new account reads "0% known".
- The level chips are HSK 1-6 with no "All" chip (the existing `HskFilterChips` has one).
- The made-for-you feature code and backend stay.

## Verification

Node `v26.15.1` for every run. Backend commit `c0d102b0`; frontend commit `0dcf13f5`.

| Command                                                                                                                                                          | Result                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/backend`: `npx vitest run` (unit)                                                                                                                          | pass: 380 files, 3846 tests                                                                                                                  |
| `apps/backend`: `npx tsc --noEmit`, `npx eslint src/modules/readers src/nest/guards`                                                                             | pass                                                                                                                                         |
| `apps/backend`: `npm run test:integration` on a disposable Postgres (pgvector image, seeded with `npx tsx prisma/seed.ts`, `TEST_DATABASE_URL` set in the shell) | 569 pass, 1 fail: `comprehension-gate.test.ts` (Story 35-11). Pre-existing: the same file fails on base `5aad419e` against the same database |
| `apps/frontend`: `npx vitest run --project='!storybook'` (`test:full`)                                                                                           | pass: 346 files, 2770 tests                                                                                                                  |
| `apps/frontend`: `npx vitest run --project storybook` (`ReadList` story)                                                                                         | pass: 6 states                                                                                                                               |
| `apps/frontend`: `npx eslint .`                                                                                                                                  | pass: 0 errors, 33 warnings, none in touched files                                                                                           |
| `npm run check`                                                                                                                                                  | pass: 13 of 13 gates                                                                                                                         |
| `npm run format:check`                                                                                                                                           | pass                                                                                                                                         |
| `npm run design-audit`                                                                                                                                           | 278 errors, the same count as base `c0d102b0`; none in touched files                                                                         |
| `npm run design-audit:foundation`                                                                                                                                | pass: 0 page-anatomy findings                                                                                                                |
| `npm run check:page-inventory`                                                                                                                                   | pass: 31 entries conform                                                                                                                     |

## Status

- Commits: backend `c0d102b0` (list contract); frontend `0dcf13f5` (read list with level chips and known share); `48638c33` (open the read list from the made-for-you control).
- Built: `GET /v1/readers/passages` adds `knownShare` and `completed`; `ReadListPage` at `/read` with `useReadList`, the `ReadList` component (chips, cards, loading, error, offline, empty-level); the level store remembered on the device; the reader page's library mode removed; `/read/made-for-you` and its page removed, with `/learn/made-for-you` and `/read/made-for-you` redirecting to `/read`.
- Typing decision (owner): "Practise typing Pinyin" points at `/read/typing` as a placeholder until 54-5. The route redirects to `/read`, so it never opens the reader with the id `typing`.
- Interpretation: a finished text says "Read" in place of "N% known" after its title. A guest sees the title only.
- Not done / limitations:
  - The frame's in-page "Menu" is not built; the app top bar already has the Menu on every page.
  - `ContentPlanStrip` keeps its "Open Made for you" control and now opens `/read` (owner decision, 2026-12-29). The label is unchanged because no frame covers that screen; retitling it is a later decision.
  - `read-loading` uses the frame's "Loading…" text rather than a spine `Skeleton`.
  - Not checked in a browser: the 44px height of the level chips and cards, and the `e2e:screens` run.
  - The backend list reads every curated text's segments on first use (cached per passage); no timing was measured.
