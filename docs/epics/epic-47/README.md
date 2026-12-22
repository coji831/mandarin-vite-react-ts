---
purpose: "Epic 47 pack: Telemetry & KPIs — week-2 registered retention, pivot churn, switch adoption, speaking-guardrail and CR/PS compliance, computed from the activity log on fixtures."
status: planned
last-verified: 2026-12-22
type: planning
---

# Epic 47: Telemetry & KPIs

**Status:** planned

Binding text: [`docs/planning/epics/epic-47.md`](../../planning/epics/epic-47.md) (wins on conflict). Roadmap: [Epic Plan 25-49](../../planning/epics-25-49.md).

## Goal

Make the product's own claims measurable: the north star (registered retention), the pivot's churn effect, whether learners switch paths, and whether the speaking guardrail is obeyed. Everything is read from the append-only activity log (Epic 32), so there is one write path and one retention rule. 47 adds no write path.

## Scope

**In:**

- North star: week-2 registered retention (days 8 to 14 after `account_registered`), with no guest telemetry. Stories 47-1 and 47-3.
- Pivot instrument: clean-hanzi adoption around `PIVOT_MASTERED_SPOKEN_MIN`, the reveal-tap rate (`pinyin_reveal_logged`) and the month 3-4 churn cohort keyed on pivot state. Story 47-4.
- Switch instrument: completed switches counted from `PathTransitionEvent` rows, on fixtures. Story 47-5.
- Guardrail compliance: weekly speaking minutes against the per-learner target, and the two-consecutive-zero-output-week flag. Story 47-6.
- Composition sanity: served mix against intended bands over fixture composed queues. Story 47-7.
- CR-01 to CR-06 and PS-01 to PS-06 compliance rows from fixture events and state; a missing row fails the export. Story 47-8.
- The KPI endpoint, the `KpiReport` type, and the internal reports page. Stories 47-9 and 47-10.
- The verification artifact with the retention definition, the taxonomy assertion and the empty-cohort test. Story 47-11.

**Out:**

- CSAT and NPS surveys: not v1.
- An admin analytics console beyond the single reports surface: not v1 (C9, the S-12B admin console).
- Funnel capture for guests: not v1 (O3). Guest rows are written only with consent (T12), and 47 reads none.
- A third-party analytics vendor: not v1.
- A chart primitive on the reports page: not v1. Spine has no chart primitive; a chart is a spine change (see the Design note).
- Any new event type or any change to the write path: not v1 (clause 7). 47 reads 32's union only.

**Edge cases (named for the stories that own them):**

- Guest: guest activity is never counted; the caption "Registered learners only; guest activity is not counted" is shown only to signed-in admins (47-9, 47-10).
- Empty: a zero denominator returns value 0 with `insufficient: true` (47-1); an empty pivot cohort returns 0, not an error (47-4).
- Error: the KPI endpoint failure returns `LOAD_ERROR` with the message "Failed to load telemetry KPIs" (47-9); the page shows the error state (47-10).
- Loading: the table shows `DataTable`'s own spinner; KPI tiles show `Skeleton` (47-10).
- Offline: not applicable to the read path beyond the error state; the reports page is an admin read, not a learner write.

## Seam contracts

- `KpiReport` type in `packages/shared-types` — the report shape: retention, pivot, switch, guardrail, composition and compliance sections, each with a value, an `insufficient` flag where the denominator can be zero. Owner: 47-9. Consumer: 47-10.
- `GET /v1/admin/telemetry/kpis` — admin-guarded (owner default), `{success, data}` envelope, error code `LOAD_ERROR`, message "Failed to load telemetry KPIs". New `ROUTE_PATTERNS` entry; it does not exist yet. Owner: 47-9. Consumer: 47-10. 48 owns the `/v1/admin/*` guard matrix over it.
- Read-only repository methods over `ActivityEvent` and `PathTransitionEvent` (Prisma models; no writes). Owner: 47-3. Consumers: 47-1, 47-4, 47-5, 47-6, 47-8.
- Frontend route `/admin/telemetry`, constant `admin_telemetry_kpis` in `apps/frontend/src/shared/constants/paths.ts` (the constant does not exist yet; added in 47-10). Owner: 47-10.
- No new event and no new write route. Event names are members of `ACTIVITY_EVENT_TYPES` (`packages/shared-types/src/index.ts`, schema at `apps/backend/src/modules/activity/schemas/activity-event.schema.ts`): `account_registered`, `speaking_session_logged`, `speaking_zero_output_flagged`, `review_rating`, `pinyin_reveal_logged`.

## Stories

| #     | Story                                                     | Status  | Commit |
| ----- | --------------------------------------------------------- | ------- | ------ |
| 47-1  | Metric definitions and pure functions (week-2 retention)  | planned | —      |
| 47-2  | Taxonomy assertion and withdrawn-name absence             | planned | —      |
| 47-3  | Read adapters over ActivityEvent and PathTransitionEvent  | planned | —      |
| 47-4  | Pivot metrics: adoption, reveal-tap rate, churn cohort    | planned | —      |
| 47-5  | Switch adoption from PathTransitionEvent (fixture-only)   | planned | —      |
| 47-6  | Guardrail compliance: weekly minutes and zero-output flag | planned | —      |
| 47-7  | Composition sanity over fixture composed queues           | planned | —      |
| 47-8  | CR-01..06 and PS-01..06 compliance rows                   | planned | —      |
| 47-9  | KPI endpoint and KpiReport type (admin-guarded)           | planned | —      |
| 47-10 | Reports page at /admin/telemetry (archetype reports)      | planned | —      |
| 47-11 | Verification artifact (retention, taxonomy, empty cohort) | planned | —      |

Story docs: `story-47-N-<short>.md` beside this README.

## Acceptance criteria

These are the binding AC from `docs/planning/epics/epic-47.md`, restated. Clause-7 corrections are recorded there.

- [ ] **AC1.** Week-2 registered retention is computable from committed events alone: `account_registered` (Epic 32's taxonomy) plus the existing activity events. The definition is in the verification artifact, not only in code. Verified by 47-1 and 47-11.
- [ ] **AC2.** Every event this epic names is emitted from Epic 32's single write path as a member of the `ActivityEvent` union (the guardrail events are emitted by Epic 37). A test asserts no feature writes its own event type outside the taxonomy, and the metric queries run on fixture events. Verified by 47-2 and 47-3. `track_preference_selected` and `track_switch_intent` are withdrawn and absent from all queries.
- [ ] **AC3.** Guest activity leaves no server-side event rows without consent (T12 holds). Verified by 47-3 (guest rows excluded from every read).
- [ ] **AC4.** The cohort query for pivot churn returns a number on seeded fixtures, and returns zero rather than an error when the cohort is empty. Verified by 47-4 and 47-11.
- [ ] **AC5.** The six CR and six PS compliance rows are computed from fixture events and state and reported; a missing row fails the report export. Verified by 47-8 (explicit test).

## Deferrals

- CSAT and NPS surveys -> not v1 (out of the epic's Boundary NON-GOALS; research MVP-16 lists them, deliberately deferred).
- Admin analytics console (S-12B) -> not v1 (C9). The single reports surface in 47-10 is the v1 scope.
- Guest funnel capture -> not v1 (O3). Guest rows only with consent (T12).
- Third-party analytics vendor -> not v1.
- Chart on the reports page -> not v1 (spine has no chart primitive; a chart is a spine change). v1 is tables and tiles.
- `PathTransitionEvent` writer (Epic 41 committed model, no committed writer found) -> epic 41. Until 41 ships one, 47-5 is fixture-only; this is an open question, not a silent gap.
- Zero-output flag emitter (cron or request path) -> epic 37 owns the emission; 47-6 reads fixtures.
- Fast Casual composer owner and its composition bands -> epic 35 and epic 38 (open question; 47-7 marks it).

## Owner decisions (recorded)

The owner delegated these items; the recommendation below was taken and is recorded here.

- **review_rating write path.** The same-transaction write (`ReviewService.ts:752`, `recordWithin(tx)`) is authoritative. Epic 32's AC4 and ADR-06 ("async after commit") are stale. 47 does not change the write path. **Correction note for Epic 32 to own:** record the same-transaction write as the current behaviour in epic 32's own file. 47 does not edit `epic-32.md`.
- **Verification artifact location.** `docs/epics/epic-47/verification-artifact-47-1.md`, committed. The repo-root `verification-artifacts/` directory is gitignored, so it is rejected: an artifact that the repo does not track would not survive as a record.
- **Metric name.** "week-2 registered retention" (days 8 to 14 after `account_registered`). D5 is cited only as the decision id.
- **Active in week 2.** Any `ActivityEvent` on days 8 to 14 after `account_registered`. No launch gate. The 10% cohort's week-1 retention is recorded as the baseline.
- **KPI endpoint guard.** Admin-guarded at `GET /v1/admin/telemetry/kpis`.
- **UI scope.** v1 is tables and tiles only, no chart. The guest caption "Registered learners only; guest activity is not counted" is shown only to signed-in admins. Table loading uses `DataTable`'s own spinner; `Skeleton` is used for KPI tiles.

### Open questions (not blocking)

- `PathTransitionEvent` writer: owned by Epic 41. No committed writer found; 47-5 is fixture-only until 41 ships one.
- Exact `PIVOT_MASTERED_SPOKEN_MIN` value: the code currently reads `300` in `apps/backend/src/config/gate-thresholds.ts`, inside the load-time band [200, 300]. 47-4 asserts the band, not the value.
- Zero-output flag emitted from a cron or the request path: owned by Epic 37. 47-6 reads fixtures either way.
- `StudyQueueComposer` owner and the Fast Casual composer: the class is at `apps/backend/src/modules/study/services/StudyQueueComposer.ts:234`; the Fast Casual composer owner is unconfirmed and sits with Epics 35 and 38.

## Verification (at close)

| Gate   | Command              | Result                                             |
| ------ | -------------------- | -------------------------------------------------- |
| Tier 2 | `quality-gates` 6-20 | not run (planning pack; close is a separate phase) |

## Design note (UI epics only)

UI scope: `reports` archetype, one internal metrics surface at `/admin/telemetry` (constant `admin_telemetry_kpis`, added in 47-10). Chrome and anatomy follow the `reports` archetype in `docs/guides/design/page-archetypes.md`: header (title h1, date-range filter), summary (headline figures), tables (one table per question). The page composes `AppLayout` -> `PageShell` -> `PageHeader` -> `PageStack` -> `PageGrid`. The `.github/page-inventory.json` entry is added in 47-10.

Resolved against spine (`spine://components/{name}`); the barrel `src/shared/components/index.tsx` is not used. Import spine components directly from `@coji831/spine-react`.

| Surface element                  | Component (spine export)                                     | States                                                                                                        |
| -------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Page header, date-range filter   | `FilterControls` or `Dropdown` (spine)                       | default, hover, focus-visible, active, disabled (filter pending), loading, empty, error                       |
| Headline KPI tiles               | `Box` variant item + `Badge`                                 | loading (`Skeleton`), default, empty (`Empty`), error (`Alert`)                                               |
| Metric tables (one per question) | `DataTable` (spine organism, `spine://components/DataTable`) | default, hover, focus, pressed, disabled; loading (its own `Spinner`), empty, error (`error` prop with retry) |
| Insufficient-data marker         | `Badge` / `Chip`                                             | default (text, not colour alone)                                                                              |
| Guest caption (admins only)      | `Alert` tone info                                            | default                                                                                                       |
| Empty report                     | `Empty`                                                      | default                                                                                                       |
| Error                            | `Alert` + `DataTable` `error` prop                           | default, focus-visible (retry)                                                                                |

Rules: no hardcoded colour, spacing, font size or `z-index`; every value reads a `var(--token)`. Tables use real table semantics (`DataTable` caption required). Filter changes do not move focus. Charts are out of v1, so no colour-only encoding arises. Spine has no chart primitive: a chart is a spine change and is not built locally.

---

Back to the index: [Epic Plan 25-49](../../planning/epics-25-49.md)
