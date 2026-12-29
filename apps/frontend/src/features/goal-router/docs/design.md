---
purpose: Design spec for the goal-router wizard (unrouted since Epic 52 story 52-2, previously at /start) — four steps, shared decision matrix, guest local storage + sign-in handoff, read-only loop previews
status: active
last-verified: 2026-12-18
type: design
---

# Feature: Goal Router — Design Spec

**Last Updated:** 2026-12-18 (Story 35-14 preview step consumes the real `GET /v1/goal-router/preview` providers)
**Status:** Active

---

## Route and archetype

| Route    | Shell                                                                                                                    | Archetype | Mode / chrome |
| -------- | ------------------------------------------------------------------------------------------------------------------------ | --------- | ------------- |
| `/start` | retired in Epic 52 (story 52-2): `StartPage` → `features/first-visit` replaces the route; `GoalRouterWizard` is unrouted | —         | —             |

The wizard surface composes shared/spine primitives only (`PageShell`, `PageStack`, `PageHeader`,
`Progress`, `Box`, `Badge`, `Chip`, `Empty`, `Skeleton`, `Alert`, `Button`, `Icon`, `TextLink`). No
feature-local stylesheet and no new page archetype.

## User flow

1. **Step 1 — Your main goal** (`GoalRouterQuestionStep`): objective (certification, everyday,
   not sure). Certification reveals the one modelled syllabus line (`HSK 3.0 (2025)`); no HSK 2.0 is
   ever offered.
2. **Step 2 — Your timeline**: horizon + weekly-hours helper text.
3. **Step 3 — Handwriting**: tolerance (`avoid`, `some`, `want`).
4. **Step 4 — Preview both loops, then choose** (`GoalRouterPreviewStep` + unchanged
   `GoalRouterCommitArea`): computed summary card, read-only loop previews, then the single commit
   control.

A guest's choice is device-local only (`pinyinpal.goalRouter.v1`, `goalRouterStorage.ts`). An
authenticated visitor returning with a matching local choice lands on step 4 and is offered the
handoff card ("Save my choice"); any successful server write clears the local key.

## Shipped component structure

| Component                | Role                                                                                                                       | Data source                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `GoalRouterWizard`       | Step state machine surface: live region, `Progress`, `PageHeader`, focus anchor, step body, controls                       | `useGoalRouter`, `useToneGateLink`                        |
| `GoalRouterQuestionStep` | Steps 1–3 (`RadioGroup` inside `Box variant="dark"`), validation error                                                     | props from `useGoalRouter`                                |
| `GoalRouterPreviewStep`  | Step 4 summary card + read-only loop previews (loading / error / empty / cards)                                            | `useLoopPreviews` → `goalRouterService.fetchLoopPreviews` |
| `GoalRouterCommitArea`   | Single primary commit CTA, inline commit error + retry, guest saved + `GuestUpsell`, handoff card, registered confirmation | `useGoalRouter` outcomes (unchanged)                      |

### Preview step (Epic 35 / Story 35-14)

- **Endpoint:** `GET ROUTE_PATTERNS.goalRouterPreview` (`/v1/goal-router/preview`), public read-only.
  Response: `LoopPreviewResponse { standardHsk: LoopPreview | null, fastCasual: LoopPreview | null }`.
- **Service:** `goalRouterService.fetchLoopPreviews()` — the only module in the feature that calls
  `apiClient`; fail-fast (`API_CONFIG.timeouts.sync`, `_skipRetry`).
- **Hook:** `useLoopPreviews(source?)` exposes `{ isLoading, error, standardHsk, fastCasual, retry }`;
  `source` is an injectable `() => Promise<LoopPreviewResponse>` (default: the real service fetch; no
  module-import network call).
- **Component states** (per provider slot):
  - `loading` — two `Skeleton` cards inside a labelled `section` with `aria-busy="true"`;
  - `error` — `Alert tone="error"` + ghost `Button` "Try again" (`retry`);
  - `null` slot — honest `Empty` with the pinned per-slot copy (`PREVIEW_SLOT_EMPTY_*`); both null —
    the existing `PREVIEW_EMPTY_*` copy; never a fabricated sample;
  - `default` — loop card per non-null slot: `h3` title, track `Badge`, summary, band `Chip`s with
    percentages as text (`bandRangeLabel` over the server `composition` bounds), and the server's
    4–6 `sampleItems` rows.
- **Read-only:** the preview step renders no commit control, issues no decision POST and writes no
  storage. `GoalRouterCommitArea` stays outside the step and owns the single commit (`POST
/v1/goal-router/decisions`, one `goal_router` history row server-side).
- **Edge:** the real `fast_casual` provider is Epic 38 — the backend returns `fastCasual: null` in
  Epic 35, so the slot renders its pinned `Empty`; both loops render when a fixture provider is
  injected (`previewSource`).
- **Copy:** all preview copy lives in `constants/steps.ts` / `constants/copy.ts`; formatting helpers
  live in `utils/loopPreview.ts`.

## States

| State   | Trigger                       | UI                                                                |
| ------- | ----------------------------- | ----------------------------------------------------------------- |
| default | complete draft on step 4      | summary card, loop card(s) / slot empties, commit area            |
| loading | preview request in flight     | `Skeleton` cards, labelled section `aria-busy="true"`             |
| empty   | null provider slot(s)         | `Empty` (per-slot copy, or both-null copy)                        |
| error   | preview request failed        | `Alert tone="error"` + ghost `Button` "Try again"                 |
| edge    | `fast_casual` slot null in 35 | per-slot `Empty`; both loops via injected fixture provider        |
| guest   | unauthenticated               | wizard + preview usable (public GET); commit is device-local only |

## Accessibility

- Step changes are announced in the wizard live region and focus moves to the step anchor (existing
  contract).
- Loop cards are read-only (no focus trap, no commit control); the retry `Button` keeps the
  `focus-visible` ring.
- Band percentages are text inside `Chip`s; sample rows form a `role="list"` / `role="listitem"`
  group; no colour-only state.
- The loading region is a labelled `section` with `aria-busy="true"` and the skeleton group announces
  `Loading`.

## Data and services

| Service / hook           | Route                                      | Notes                                                          |
| ------------------------ | ------------------------------------------ | -------------------------------------------------------------- |
| `submitGoalDecision`     | `POST /v1/goal-router/decisions`           | registered commit; server recomputes the decision              |
| `persistGuestGoalChoice` | `POST /v1/goal-router/decisions`           | sign-in handoff; clears device-local key only after success    |
| `fetchLoopPreviews`      | `GET /v1/goal-router/preview`              | public read-only; 500 `LOAD_FAILED` envelope                   |
| `goalRouterStorage`      | device-local key `pinyinpal.goalRouter.v1` | guest choice read/save/clear; corrupt values degrade to null   |
| `useGoalRouter`          | —                                          | 4-step machine, display decision, commit/handoff orchestration |
| `useLoopPreviews`        | —                                          | preview fetch state + injectable source                        |
| `useToneGateLink`        | `GET /v1/tone-gate/status`                 | link-only hint to `/start/tone` (no guard)                     |

## Verification surface

- `hooks/__tests__/useLoopPreviews.test.ts` — real endpoint call, injectable source, error + retry,
  null slots.
- `components/__tests__/GoalRouterPreviewStep.test.tsx` — real provider response (standard card +
  `fast_casual` `Empty`), both loop cards via injectable fixture provider, loading `aria-busy`,
  error + ghost retry, both-null `Empty`, read-only guarantee.
- `components/__tests__/GoalRouterWizard.integration.test.tsx` — step-4 summary + preview + honest
  slot empty, both loops via fixture response, loading/error/retry, no POST / no storage write,
  commit flow (one POST, confirmation, error retry, guest/handoff paths).
- `services/__tests__/goalRouterService.test.ts` — preview GET + 500 propagation, decision POST.
- `utils/__tests__/loopPreview.test.ts` — band range percentage formatting.
- `constants/__tests__/copy.test.ts` — pinned labels including preview copy.
