---
purpose: "Story 41-6 — SRS interval carry, spoken retention maintenance and PS-02 audio exclusion (backend)"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 41-6: SRS carry and maintenance

**Status:** planned

## Requirement

**As a** learner mid-way through my spoken reviews, **I want** my in-progress intervals kept and my spoken words kept in review, **so that** the switch costs me no progress.

### Acceptance criteria

- [ ] AC5: existing `SrsCardState` timestamps (`lastReviewed`, `nextReview`, `intervalDays`) are equal before and after the switch (timestamp equality test).
- [ ] Carried-over words remain in low-frequency review (spoken retention).
- [ ] AC11 (PS-02): a carried-over item marked audio-and-meaning mastered is excluded from beginner Pinyin and isolated audio-intro drills on the Standard track.
- [ ] AC4 (daily cap, across a week): the bridge schedule stays within 10 new items per day.

### Rules

- No SRS row is rewritten by the switch except the fields the switch owns.
- The PS-02 rule is the same rule as Epic 35.

## Verification

| Command                                               | Result |
| ----------------------------------------------------- | ------ |
| `npx vitest run` on the SRS carry test (apps/backend) | —      |

## Status

- Commits: none yet.
- Not done / limitations: none planned.
