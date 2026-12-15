---
purpose: "Area index for business requirements, epics, user stories, and planning docs"
status: active
last-verified: 2026-12-15
type: area-index
---

# Business Requirements

**Last Updated:** December 15, 2026

This folder contains business requirements, epics, user stories, and project planning documents for the project.

## Planning

- Epics 25+ build against the **ratified epic plan** in [../planning](../planning/); BRs for epics 25+ live here.

## Epic Status Vocabulary

Controlled vocabulary for epic status in BR docs:

| Status      | Meaning                                                                                         |
| ----------- | ----------------------------------------------------------------------------------------------- |
| Planned     | Scheduled in the ratified epic plan; BR drafted, work not started                               |
| In Progress | Work active                                                                                     |
| Completed   | All ACs met, closed                                                                             |
| Parked      | Halted pending revalidation (gate unmet)                                                        |
| Retired     | Superseded/abandoned; preserved for traceability                                                |
| Deferred    | Real, committed scope intentionally scheduled outside the current plan (e.g., epic-49, Phase-4) |

## Active Epics

| Epic                                                                                                        | Status                                                                                                                                                                                                                           |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Epic 24: NestJS Shell Migration](./epic-24-nestjs-shell-migration/README.md)                               | Completed                                                                                                                                                                                                                        |
| [Epic 25: Secure Guest Identity & Route Gating](./epic-25-secure-guest-identity-and-route-gating/README.md) | Completed                                                                                                                                                                                                                        |
| [Epic 26: Practice Calibration](./epic-26-practice-calibration/README.md)                                   | Completed                                                                                                                                                                                                                        |
| [Epic 27: Lexical & Mastery Spine](./epic-27-lexical-mastery-spine/README.md)                               | Completed                                                                                                                                                                                                                        |
| [Epic 28: HSK 1–2 + Top 200 Dataset](./epic-28-hsk-dataset/README.md)                                       | Completed                                                                                                                                                                                                                        |
| [Epic 29: Shared Pinyin & Tone Gate](./epic-29-shared-pinyin-tone-gate/README.md)                           | In Progress (29-0/29-1/29-2 complete; 29-4 in-progress; 29-3/29-5 blocked on 34 → 31 → Q11)                                                                                                                                      |
| [Epic 30: Goal-Based Router](./epic-30-goal-based-router/README.md)                                         | In Progress — Phase 5 close-readiness NOT CLOSED (30-0…30-4 complete, 30-2…30-4 DB-verified 2026-12-15; 30-5 in-progress; M2 30-6…30-8 blocked on Epics 35/38 and Story 29-6; Tier 2 green except pre-existing Gate 17 / KF-006) |
| [Epic 49: Traditional Character Toggle](./epic-49-traditional-characters/README.md)                         | Deferred (Phase-4)                                                                                                                                                                                                               |

## Archived Epics

Completed epics (1–23) are archived in [./archive](./archive/README.md) — a per-epic **outcome record** table (portfolio evidence shelf). Content is preserved verbatim.

## Guides

- [Workflow Checklist](../guides/operations/workflow.md)
- [Git Conventions & Branch Strategy](../guides/conventions/git.md)
- [Frontend Conventions](../guides/conventions/frontend.md)
- [Backend Conventions](../guides/conventions/backend.md)
- [Knowledge Base](../knowledge-base/README.md)

## Templates

- [Business Requirements Large Epic Template](../templates/epic-business-requirements-template.md)
- [Business Requirements Small Epic Template](../templates/epic-business-requirements-template.md)
- [Business Requirements Story Template](../templates/story-business-requirements-template.md)

## Usage

- Always use the templates in [../templates](../templates/) for new business requirements and stories.
- For implementation details, see [../issue-implementation](../issue-implementation/).
