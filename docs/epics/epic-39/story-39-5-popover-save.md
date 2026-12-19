---
purpose: "Story 39-5 — Popover reveal, save and coachmark"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 39-5: Popover reveal, save and coachmark

**As a** reader, **I want** the word popover to show pinyin with tone numbers, gloss and audio, with one-tap save, **so that** I can learn a word without leaving the passage.

A first-visit coachmark explains the tap; its dismissal persists. The popover extends the existing `WordPopover.tsx`.

## Acceptance criteria

- [ ] The popover shows pinyin with tone numbers, gloss and TTS replay from the lookup (39-3). Verify: component test.
- [ ] One-tap Save calls the review write with the lookup's `saveDimension`; success announces `role="status"`, failure `role="alert"`. Verify: component test with a mocked service.
- [ ] Hanzi hit area is at least `var(--size-touch)` in both axes, with horizontal padding from `var(--space-xs)` (AC7). Verify: component test.
- [ ] The coachmark "Tap any character for Pinyin & audio" appears on first visit, its dismiss control is labelled "Dismiss tip", and the dismissed state survives a reload (AC8). Verify: story assertion across a reload.
- [ ] Lookup and save go through `features/readers/services` and a hook; no `apiClient` call in a component. Verify: grep.

## Rules

- `readingStore` has no persistence today; add the persist middleware with a guest-persisted slice for the coachmark only.
- Mode never disables Save for a signed-in user; a guest sees Save disabled with a sign-in prompt.
- No Tooltip or Alert for the coachmark; reader-local component.
- Popover focus: moves in on open, Escape closes, focus returns to the token.

## Verification

| Command                                                   | Result                       |
| --------------------------------------------------------- | ---------------------------- |
| `quality-gates` Tier 1 (rows 1-5, 21)                     | pending (story not started)  |

## Status

- Commits: none yet.
- Not done / limitations: all acceptance criteria pending.
