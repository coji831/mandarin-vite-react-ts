---
purpose: "Story 41-6 — SRS interval carry, spoken retention maintenance and PS-02 audio exclusion (backend)"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 41-6: SRS carry and maintenance

**Status:** completed

## Requirement

**As a** learner mid-way through my spoken reviews, **I want** my in-progress intervals kept and my spoken words kept in review, **so that** the switch costs me no progress.

### Acceptance criteria

- [x] AC5: existing `SrsCardState` timestamps (`lastReviewed`, `nextReview`, `intervalDays`) are equal before and after the switch (timestamp equality test).
- [x] Carried-over words remain in low-frequency review (spoken retention).
- [x] AC11 (PS-02): a carried-over item marked audio-and-meaning mastered is excluded from beginner Pinyin and isolated audio-intro drills on the Standard track. Proven by the test `carryover keeps the audio_spoken row unchanged (41-6), so a mastered row carried from the bridge is suppressed from audio_intro (PS-02, AC11)` in `apps/backend/src/modules/study/services/__tests__/StudyQueueCandidateProvider.test.ts` (commit 84e61781); its control case passes. The suppression is Epic 35's `StudyQueueCandidateProvider`, which is unchanged.
- [x] AC4 (daily cap, across a week): the bridge schedule stays within 10 new items per day.

### Rules

- No SRS row is rewritten by the switch except the fields the switch owns.
- The PS-02 rule is the same rule as Epic 35.

## Verification

| Command                                            | Result                                                                    |
| -------------------------------------------------- | ------------------------------------------------------------------------- |
| `npx vitest run src/modules/bridge` (apps/backend) | 7 files, 53 tests passed (incl. srsCarry.test.ts, bridgeSchedule.test.ts) |
| `npm run typecheck --workspace=@mandarin/backend`  | clean                                                                     |
| `npm run format:check`                             | all matched files use Prettier code style                                 |
| `npm run lint`                                     | 0 errors, 30 warnings (pre-existing, none in bridge)                      |
| `npm run build`                                    | exit 0                                                                    |
| `npm test`                                         | exit 0 (changed scope)                                                    |

## Status

- Commits: 64cbaca1 (`feat(epic-41): add SRS carry and maintenance`); 84e61781 (`test(epic-41): prove PS-02 suppresses carried mastered audio drills`, AC11 proof).
- Landed: `services/srsCarry.ts` (carry owns no SRS field; read-only low-frequency maintenance selection; PS-02 drill filter over the shared `isMastered` and `getStudiedSet`); `services/bridgeSchedule.ts` (`scheduleGapQueue`: entry i due on offset `floor(i / cap)`); `BridgeConfirmService` now persists the full ordered queue with day offsets (BRIDGE_DAILY_CAP per day) instead of the day-one list.
- Not done / limitations: "low-frequency review" is expressed as selection over the existing interval-based `nextReview`; no SRS row is rewritten, so AC5 holds by construction. The PS-02 filter `filterPs02Drills` is exported but has no production caller: the bridge module has no drill composer and no item-list read route (`GET /v1/bridge/carryover` returns counts only), and the study module cannot be imported from the bridge module. Wiring it would need a new read route; AC11 is therefore met through Epic 35's composer, not through this filter. The Standard-track suppression itself is applied by Epic 35's `StudyQueueCandidateProvider` (`apps/backend/src/modules/study/services/StudyQueueCandidateProvider.ts`, `isMastered` over `audio_spoken`), which serves every learner's mastered audio rows. Tier 2 gates (6-20) are not run in this story build.
