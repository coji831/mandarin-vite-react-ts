# Project Documentation — the System Map (the Tree)

> This file IS the tree: root, branch tables, and machine-derived layer lists all live here;
> leaves stay in their own files. The map is generated — never hand-sync.

## The tree — shape at a glance

```mermaid
graph TD
  ROOT[docs/README.md — the tree<br/>TOC · generated tree · scoreboard · flags]
  ROOT --> L1[Layer 1 · Product / Business]
  ROOT --> L2[Layer 2 · Planning]
  ROOT --> L3[Layer 3 · Architecture / Decisions]
  ROOT --> L4[Layer 4 · Design System]
  ROOT --> L5[Layer 5 · Docs / Guides]
  ROOT --> L6[Layer 6 · Agentic System]
  ROOT --> L7[Layer 7 · Working / Evidence]
  ROOT --> COV[coverage.md — A1–A10 full ledger]
  L2 -.gen.-> E[active epics + archive pointer]
  L3 -.gen.-> D[decisions]
  L5 -.gen.-> IX[area indexes]
  L6 -.gen.-> AG[A10 micro-readout]
  L7 -.pointer.-> W[verification-artifacts/ — pointer rows only]
```

## TL;DR — this repo at a glance

- **Stack:** React 19 + Vite + TypeScript (frontend) · NestJS 11 (Express platform adapter) + Prisma on PostgreSQL (backend; NestJS 11 is the production entry) · Redis/Upstash cache · Railway (one service: API and web) + Neon DB, Terraform IaC in `infra/`.
- **State:** Context + reducers + shared Zustand stores (`userStore`, `uiStore`, `hubStore`) plus feature stores (mnemonic, quizSession, reading, audio).
- **Epics:** ratified roadmap + decision records in [planning](planning/) · archived back-catalog in [archive](business-requirements/archive/README.md).
- **Ratified decisions:** BM-1 business model · epic plan 25–49 + OI-1…OI-10 · D1/D7 (NestJS 11 shell-swap) · ADR-001…005 design ADRs · ADR-006 `proposed`. Full list in `.github/decision-log.json`.
- **Design system:** `DESIGN.md` tokens machine-linted (`green`) · component registry `green` (`check:registry-stories` green) · page inventory **19/21 conform · 2/21 diverges** — the living divergence tracker.
- **Gates:** canonical gate table in the `quality-gates` skill; local solo-dev gates (`check:registry-stories`, `check:page-inventory`, `design-audit`).

## What are you here for?

| You are…             | Start here                                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| New developer        | [`guides/getting-started/quickstart.md`](guides/getting-started/quickstart.md) → `project-overview.md` → this map's Docs/Guides layer                                           |
| Agent writing code   | [`agent-instructions.md`](../.claude/rules/agent-instructions.md) (always on) → `.claude/rules/*.md` (scoped by `paths`)                                                      |
| Design work          | [`DESIGN.md`](../DESIGN.md) → [`guides/design/page-archetypes.md`](guides/design/page-archetypes.md) → [`guides/design/design-reasoning.md`](guides/design/design-reasoning.md) |
| Business / planning  | [`business/business-model.md`](business/business-model.md) (BM-1) → [`planning/epics-25-49.md`](planning/epics-25-49.md)                                                        |
| Auditing / freshness | this map → [`quality-gates`](../.claude/skills/quality-gates/SKILL.md) gate table → `check:*` scripts                                        |

---

## Status vocabulary

The per-class status vocabulary lives in
[`documentation-standards.md`](../.claude/rules/documentation-standards.md)
(§ Leaf Front-Matter Standard) — the instruction owns the conventions.

---

**Last Updated:** December 15, 2026

<!-- system-map:generated -->
<!-- generated 2026-12-31 by scripts/generate-system-map.mjs — DO NOT EDIT; run `npm run generate:system-map` -->

## The tree

Generated full tree — every tracked leaf (purpose · status · link), nested layer → small branch. `review` = stale > 6 weeks (machine override); scanned .md leaves must carry YAML front-matter (purpose/status/last-verified) — absence is a hard `check:system-map` failure; HTML leaves use a `<!-- last-verified: -->` marker.

- [Layer 1 · Product / Business — review · 5 leaves](#layer-1)
- [Layer 2 · Planning — planned · 44 leaves](#layer-2)
- [Layer 3 · Architecture / Decisions — planned · 8 leaves](#layer-3)
- [Layer 4 · Design System — review · 10 leaves](#layer-4)
- [Layer 5 · Docs / Guides — review · 134 leaves](#layer-5)
- [Layer 6 · Agentic System — active · 35 leaves](#layer-6)
- [Layer 7 · Working / Evidence — active · 1 leaves](#layer-7)

<details id="layer-1"><summary>Layer 1 · Product / Business — review · 5 leaves</summary>

#### Model

| Purpose | Status | Link |
| --- | --- | --- |
| Area index for the business domain — the locked product/business model and its supporting research | active | [docs/business/README.md](business/README.md) |
| Locked business model — demo-guest + data-driven learning road | ratified | [docs/business/business-model.md](business/business-model.md) |

#### Research

| Purpose | Status | Link |
| --- | --- | --- |
| Official ratified feature inventory — post-calibration feature set for a registered user (all phases unlocked) | **review** | [docs/business/research/feature-inventory.md](business/research/feature-inventory.md) |
| 2026 trend/standard fact-check × LLM/RAG-readiness audit of the feature inventory (Axes 1–2) | **review** | [docs/business/research/feature-validation-2026.md](business/research/feature-validation-2026.md) |
| 2026 research round parsed findings (M1–M19) — source data for the business model validation | **review** | [docs/business/research/research-findings-2026.md](business/research/research-findings-2026.md) |

</details>

<details id="layer-2"><summary>Layer 2 · Planning — planned · 44 leaves</summary>

#### Planning

| Purpose | Status | Link |
| --- | --- | --- |
| Area index for ratified planning docs — epics 25–49 + the D7 backend shell-swap track | active | [docs/planning/README.md](planning/README.md) |
| Backlog of enhancement ids moved out of epic acceptance criteria by owner decision so that an epic could close, each with its origin, the decision date and the trigger to pick it up. | active | [docs/planning/enhancements.md](planning/enhancements.md) |
| Ratified epic plan 25–49 — dual-path product track + retained platform track, with the OI-1…OI-10 decision record | ratified | [docs/planning/epics-25-49.md](planning/epics-25-49.md) |
| Roadmap for epics 50–58, the UI redesign around two open feature sets, with its build and audit process | ratified | [docs/planning/epics-50-58.md](planning/epics-50-58.md) |
| Decision record for open items OI-1 to OI-10 raised during the 25-40 re-slice | ratified | [docs/planning/open-items-oi-1-10.md](planning/open-items-oi-1-10.md) |
| How the 25-40 plan differs from the earlier slice, and why each change was made | historical | [docs/planning/re-slice-notes.md](planning/re-slice-notes.md) |

#### Epics

| Purpose | Status | Link |
| --- | --- | --- |
| Secure Guest Identity & Route Gating | ratified | [docs/planning/epics/epic-25.md](planning/epics/epic-25.md) |
| Practice Calibration: Engine Fixes + Guest Lane + Phase-B Formats | ratified | [docs/planning/epics/epic-26.md](planning/epics/epic-26.md) |
| Lexical & mastery spine — one canonical word, four independent skill dimensions, a per-learner track, and the HSK 3.0 rebase. Absorbs epics 27 and 28. | ratified | [docs/planning/epics/epic-27.md](planning/epics/epic-27.md) |
| HSK 1-2 + Top 200 dataset — re-tag and complete the existing corpus to the pack's dataset definition. Carries MVP-02. | ratified | [docs/planning/epics/epic-28.md](planning/epics/epic-28.md) |
| Shared Pinyin & tone gate — the onboarding foundation that both tracks pass through, scored on isolated tone pairs. Carries MVP-04 and BM-3. | ratified | [docs/planning/epics/epic-29.md](planning/epics/epic-29.md) |
| Goal-based router — three questions that set the track; closed 2026-12-15 on M1 scope (real loop preview moved to Epics 35/38; post-gate wiring moved to Epic 29). Carries MVP-03. | ratified | [docs/planning/epics/epic-30.md](planning/epics/epic-30.md) |
| ASR Pronunciation & Tone Feedback | ratified | [docs/planning/epics/epic-31.md](planning/epics/epic-31.md) |
| ActivityEvent Substrate | ratified | [docs/planning/epics/epic-32.md](planning/epics/epic-32.md) |
| Observability & Production Hardening | ratified | [docs/planning/epics/epic-33.md](planning/epics/epic-33.md) |
| AI Gateway, Observability & Cost Governance | ratified | [docs/planning/epics/epic-34.md](planning/epics/epic-34.md) |
| Standard HSK loop — weighted queue composition over the existing review and quiz lanes, with the 80/20 recognition-vs-writing split. Carries MVP-05 and MVP-06. | ratified | [docs/planning/epics/epic-35.md](planning/epics/epic-35.md) |
| Writing practice surface — a trace-and-self-grade mode over the existing stroke player, plus the handwriting rating path. Carries MVP-07. Net-new UI. | ratified | [docs/planning/epics/epic-36.md](planning/epics/epic-36.md) |
| Speaking guardrail — weekly minutes, 15-minute prompts, external tutor links and the two-week nudge that prevents Mute Chinese. Carries MVP-08. Net-new UI. | ratified | [docs/planning/epics/epic-37.md](planning/epics/epic-37.md) |
| Fast Casual loop — 80/20/0 audio-first composition with writing suppressed server-side. Carries MVP-09. | ratified | [docs/planning/epics/epic-38.md](planning/epics/epic-38.md) |
| Reader with progressive reveal — today's tap-to-lookup reader plus the three render modes and no permanent ruby text. Carries MVP-10 and absorbs epic 32. | ratified | [docs/planning/epics/epic-39.md](planning/epics/epic-39.md) |
| Rolling lag and the digital-reading pivot — the readiness diagnostic and the data-threshold switch to clean hànzi plus Pinyin typing. Carries MVP-11, MVP-12 and supersedes epic 40. | ratified | [docs/planning/epics/epic-40.md](planning/epics/epic-40.md) |
| Path-switch bridge — carryover summary and the four-tier gap queue, unidirectional in v1. Carries MVP-13. | ratified | [docs/planning/epics/epic-41.md](planning/epics/epic-41.md) |
| Assistant Explain + Deterministic Retrieval Seam | ratified | [docs/planning/epics/epic-42.md](planning/epics/epic-42.md) |
| Assistant Conversation (Text SSE) | ratified | [docs/planning/epics/epic-43.md](planning/epics/epic-43.md) |
| Guardian Content + Agent Contract | ratified | [docs/planning/epics/epic-44.md](planning/epics/epic-44.md) |
| FSRS Deep Modeling: `srs-core` + Fitting | ratified | [docs/planning/epics/epic-45.md](planning/epics/epic-45.md) |
| HSK Exam-Prep Mode | ratified | [docs/planning/epics/epic-46.md](planning/epics/epic-46.md) |
| Telemetry & KPIs — retention, pivot churn, switch adoption and speaking compliance on the activity log. Carries MVP-15. | ratified | [docs/planning/epics/epic-47.md](planning/epics/epic-47.md) |
| Release readiness — minimal RBAC, end-to-end verification across every CR/PS path, feature flags, gated rollout and rollback. Carries MVP-14, 16, 17 and VER-01..04. | ratified | [docs/planning/epics/epic-48.md](planning/epics/epic-48.md) |
| Traditional Characters — the pre-existing deferred epic, renumbered from 41. Not scheduled; kept so its scope and its re-derivation condition survive the rescope. | ratified | [docs/planning/epics/epic-49.md](planning/epics/epic-49.md) |
| Shell: five tabs, new addresses with redirects, the top menu and the screen check the redesign epics build on | ratified | [docs/planning/epics/epic-50.md](planning/epics/epic-50.md) |
| Epic 51 plan: one Start that runs what is due, under the Today tab | completed | [docs/planning/epics/epic-51.md](planning/epics/epic-51.md) |
| Epic 52 plan: a first visit that gives value, then a skippable goal and tone check | ratified | [docs/planning/epics/epic-52.md](planning/epics/epic-52.md) |
| Epic 53 plan: Progress counts what the learner did, and past exams and quizzes are listed | ratified | [docs/planning/epics/epic-53.md](planning/epics/epic-53.md) |
| Epic 54 plan: reading with tappable words, meanings, word and character sheets, and Pinyin typing | ratified | [docs/planning/epics/epic-54.md](planning/epics/epic-54.md) |
| Epic 55 plan: HSK goal and level page, writing from memory, mock exam, quick test and grammar by level | draft | [docs/planning/epics/epic-55.md](planning/epics/epic-55.md) |
| Epic 56 plan: speaking hub with timed prompts, a speaking log, a weekly target and audio drills | draft | [docs/planning/epics/epic-56.md](planning/epics/epic-56.md) |
| Epic 57 plan: library, settings, assistant and feedback move to the new design and replaced screens are removed | draft | [docs/planning/epics/epic-57.md](planning/epics/epic-57.md) |
| Epic 58 plan: account export and deletion, security scan, alerts, load test and launch sign-off | draft | [docs/planning/epics/epic-58.md](planning/epics/epic-58.md) |

#### Business requirements

| Purpose | Status | Link |
| --- | --- | --- |
| Area index for business requirements, epics, user stories, and planning docs | active | [docs/business-requirements/README.md](business-requirements/README.md) |
| NestJS 11 shell-swap — full-scoped serial Epic 24 runs FIRST to completion (15 stories), then epics 25–28 land on NestJS; 24-16 BLOCKING pre-merge release gate | **review** | [docs/business-requirements/epic-24-nestjs-shell-migration/README.md](business-requirements/epic-24-nestjs-shell-migration/README.md) |

#### Issue implementation

| Purpose | Status | Link |
| --- | --- | --- |
| Area index for technical implementation docs (epics and stories) | active | [docs/issue-implementation/README.md](issue-implementation/README.md) |
| Epic 24 implementation — full-scoped serial NestJS 11 shell-swap (D7), runs first; 25–28 after on NestJS | **review** | [docs/issue-implementation/epic-24-nestjs-shell-migration/README.md](issue-implementation/epic-24-nestjs-shell-migration/README.md) |

</details>

<details id="layer-3"><summary>Layer 3 · Architecture / Decisions — planned · 8 leaves</summary>

| Purpose | Status | Link |
| --- | --- | --- |
| Index of Architecture Decision Records (ADRs) — ADR-001…005 in design-reasoning.md, ADR-006 and ADR-011/012 here, plus the machine decision-log catalog | **review** | [docs/guides/adr/README.md](guides/adr/README.md) |
| Machine catalog of ADR/D/OI/BM decisions | planned | [.github/decision-log.json](../.github/decision-log.json) |
| High-level system design decisions, architectural patterns, and technology choices | active | [docs/architecture.md](architecture.md) |
| ADR-013 — composition and portals/focus: extract a shared useFocusTrap hook instead of adopting Radix at epic 43, and the rule for when a portal is allowed | **review** | [docs/guides/adr/composition-portals-focus.md](guides/adr/composition-portals-focus.md) |
| 4 data tiers — storage, cache, and module dependency rules for content vs user data | **review** | [docs/guides/adr/data-tiering-architecture.md](guides/adr/data-tiering-architecture.md) |
| ADR-011 — the ratified North Star visual direction for PinyinPal: 'Night Bench' (dark instrument register + a light paper surface for long-form reading only), and the status of the light 'Reading Room' alternative. | **review** | [docs/guides/adr/design-direction-night-bench.md](guides/adr/design-direction-night-bench.md) |
| ADR-014 — the lexical hub is a navigator, not a session: it becomes a standalone cross-page peek sheet in the popover layer (no route, one history entry per open), and --size-hub-sheet lands through ADR-005's token route. | **review** | [docs/guides/adr/lexical-hub-sheet.md](guides/adr/lexical-hub-sheet.md) |
| ADR-012 — lands ADR-011 consequence 3's paper surface token family through ADR-005's route: the nine names, their values, why they are PinyinPal domain names rather than spine generics, and how the reading page selects the register. | **review** | [docs/guides/adr/paper-surface-tokens.md](guides/adr/paper-surface-tokens.md) |

</details>

<details id="layer-4"><summary>Layer 4 · Design System — review · 10 leaves</summary>

#### Design docs

| Purpose | Status | Link |
| --- | --- | --- |
| Design tokens and component specifications for the PinyinPal Mandarin learning platform. Warm gold accent (rgba(216,164,92)) on a near-black warm canvas (#17130f). | active | [DESIGN.md](../DESIGN.md) |
| Every utility, pattern and animation class the three stylesheets declare, with its first declarations | active | [docs/guides/design/css-class-catalog.md](guides/design/css-class-catalog.md) |
| Enable design decision-making — not just _what_ tokens exist, but _why_ and _when_ to use them | **review** | [docs/guides/design/design-reasoning.md](guides/design/design-reasoning.md) |
| The flex scroll chain and the layout failure modes it prevents, with the worked examples | **review** | [docs/guides/design/layout-physics.md](guides/design/layout-physics.md) |
| The page-level contract — a finite set of named Focus-First page skeletons every page parameterizes | active | [docs/guides/design/page-archetypes.md](guides/design/page-archetypes.md) |
| The consumption contract for the installed design system: which components are spine's, how spine's CSS layer resolves against ours, whose each token namespace is, and where to look before writing UI. | active | [docs/guides/design/spine-usage.md](guides/design/spine-usage.md) |
| The 12 UIUX fundamentals applied to PinyinPal, the 7-layer QA pyramid, the consolidated AI-slop checklist, and the 2026 fact-check corrections — the committed source of record for UI quality | **review** | [docs/guides/design/uiux-fundamentals.md](guides/design/uiux-fundamentals.md) |
| Reference index of the 29 verified UI/UX study resources (what each teaches, its PinyinPal application, and adoption status) — the entry point for future UI research | **review** | [docs/guides/design/uiux-resources.md](guides/design/uiux-resources.md) |

#### Catalogs

| Purpose | Status | Link |
| --- | --- | --- |
| Shared-component registry — the machine-checked catalog | green | [.github/component-registry.json](../.github/component-registry.json) |
| Page route→archetype→story consistency ledger — 37/37 conform · 0/37 diverges (0 doc-only) | green | [.github/page-inventory.json](../.github/page-inventory.json) |

</details>

<details id="layer-5"><summary>Layer 5 · Docs / Guides — review · 134 leaves</summary>

#### Getting started

| Purpose | Status | Link |
| --- | --- | --- |
| Comprehensive setup and workflow documentation for the PinyinPal project | active | [docs/guides/getting-started/README.md](guides/getting-started/README.md) |
| Single source of truth for all environment variables used by the system | active | [docs/guides/getting-started/environment-setup.md](guides/getting-started/environment-setup.md) |
| High-level overview of the monorepo structure, tech stack, and development workflow | active | [docs/guides/getting-started/project-overview.md](guides/getting-started/project-overview.md) |
| Get the app running locally | active | [docs/guides/getting-started/quickstart.md](guides/getting-started/quickstart.md) |

#### Setup

| Purpose | Status | Link |
| --- | --- | --- |
| Complete guide for running the NestJS backend locally, understanding architecture, and following development best practices | active | [docs/guides/setup/backend-development.md](guides/setup/backend-development.md) |
| Comprehensive PostgreSQL and Prisma setup for local development and production | active | [docs/guides/setup/database.md](guides/setup/database.md) |
| Comprehensive guide for frontend development with React, TypeScript, and Vite | active | [docs/guides/setup/frontend-development.md](guides/setup/frontend-development.md) |
| Configure ESLint, Prettier, and TypeScript checking in the project | **review** | [docs/guides/setup/linting.md](guides/setup/linting.md) |
| Configure Redis for caching, session management, and rate limiting | **review** | [docs/guides/setup/redis.md](guides/setup/redis.md) |
| Monorepo-wide ESLint, Prettier, TypeScript, and Vitest configuration standards | **review** | [docs/guides/setup/tooling-standards.md](guides/setup/tooling-standards.md) |
| Configure Vite for React frontend development, including dev server, proxy setup, and build optimization | **review** | [docs/guides/setup/vite.md](guides/setup/vite.md) |

#### Operations

| Purpose | Status | Link |
| --- | --- | --- |
| Application-specific Redis caching patterns, key strategies, monitoring, and performance tuning | active | [docs/guides/operations/caching-patterns.md](guides/operations/caching-patterns.md) |
| How to deploy, verify and roll back pinyin-pal on Railway, and how previews and staging work | active | [docs/guides/operations/deployment.md](guides/operations/deployment.md) |
| What each pinyin-pal environment owns and what previews share | active | [docs/guides/operations/env-isolation.md](guides/operations/env-isolation.md) |
| How the system's infrastructure services work together — dependencies, data flow, and ops tasks | active | [docs/guides/operations/infrastructure.md](guides/operations/infrastructure.md) |
| Which variables each pinyin-pal environment needs and where each value comes from; names only | active | [docs/guides/operations/secret-inventory.md](guides/operations/secret-inventory.md) |
| How to rotate each pinyin-pal secret without losing service | active | [docs/guides/operations/secret-rotation.md](guides/operations/secret-rotation.md) |
| Where Terraform state lives for infra/ and how to recover it | active | [docs/guides/operations/terraform-state-recovery.md](guides/operations/terraform-state-recovery.md) |
| Common development, deployment, and integration issues and how to resolve them | **review** | [docs/guides/operations/troubleshooting.md](guides/operations/troubleshooting.md) |
| Step-by-step development workflow — design, plan, implement, test, review | **review** | [docs/guides/operations/workflow.md](guides/operations/workflow.md) |

#### Testing

| Purpose | Status | Link |
| --- | --- | --- |
| Patterns, examples, and configuration for testing backend services (apps/backend) | active | [docs/guides/testing/backend.md](guides/testing/backend.md) |
| How to pin a security or coverage audit as a test that re-derives its subject from source, and how to leave tripwires when a feature is deliberately removed | **review** | [docs/guides/testing/executable-audits.md](guides/testing/executable-audits.md) |
| Patterns, examples, and configuration for testing frontend code | **review** | [docs/guides/testing/frontend.md](guides/testing/frontend.md) |
| Maintained, versioned list of KNOWN pre-existing failures so agents don't re-triage the same known-broken items | active | [docs/guides/testing/known-failures.md](guides/testing/known-failures.md) |
| How to run, view, mock and verify a Storybook story for a shared component | **review** | [docs/guides/testing/storybook.md](guides/testing/storybook.md) |

#### Integrations

| Purpose | Status | Link |
| --- | --- | --- |
| Unified guide for cookie-based authentication, CORS setup, API communication, and frontend-backend sync | **review** | [docs/guides/integrations/frontend-backend.md](guides/integrations/frontend-backend.md) |
| Step-by-step guide for integrating the Google Gemini API for natural language generation, text analysis, and AI-powered features | **review** | [docs/guides/integrations/gemini-api.md](guides/integrations/gemini-api.md) |
| How spoken audio is delivered to the browser — the unified audio capability and per-sentence resolution | active | [docs/guides/integrations/tts-audio-pipeline.md](guides/integrations/tts-audio-pipeline.md) |

#### Data

| Purpose | Status | Link |
| --- | --- | --- |
| Canonical reference for the 35-step hash-gated delta seed pipeline (all-in-DB content) | active | [docs/guides/data/seed-pipeline.md](guides/data/seed-pipeline.md) |

#### Conventions

| Purpose | Status | Link |
| --- | --- | --- |
| API client conventions, error handling, and service layer patterns for frontend-backend communication | **review** | [docs/guides/conventions/api-client.md](guides/conventions/api-client.md) |
| Standard for creating and maintaining backend modules in the modular monolith | **review** | [docs/guides/conventions/backend.md](guides/conventions/backend.md) |
| Standard pattern for creating one-time data seeding, migration, and external dataset import scripts using Prisma | **review** | [docs/guides/conventions/data-import-scripts.md](guides/conventions/data-import-scripts.md) |
| Frontend coding standards, conventions, and patterns | active | [docs/guides/conventions/frontend.md](guides/conventions/frontend.md) |
| Branch strategy, PR naming and the pointer to the commit-message rule | active | [docs/guides/conventions/git.md](guides/conventions/git.md) |
| File, folder, and naming conventions for both frontend and backend code across the monorepo | **review** | [docs/guides/conventions/naming-standards.md](guides/conventions/naming-standards.md) |
| Mandatory security standards for all backend and frontend code across the monorepo | **review** | [docs/guides/conventions/security.md](guides/conventions/security.md) |
| Reducer, action, selector, and React Context state management patterns | **review** | [docs/guides/conventions/state-management.md](guides/conventions/state-management.md) |

#### References

| Purpose | Status | Link |
| --- | --- | --- |
| Redirect index for the old flat docs/guides/ structure | **review** | [docs/guides/references/README.md](guides/references/README.md) |

#### Knowledge base

| Purpose | Status | Link |
| --- | --- | --- |
| Area index for deep-dive concepts, patterns, and reference materials | active | [docs/knowledge-base/README.md](knowledge-base/README.md) |
| Area index for agent-operations articles — development pipeline, design workflows, tooling, prompting | **review** | [docs/knowledge-base/agentics/README.md](knowledge-base/agentics/README.md) |
| Conceptual deep-dive into the full development lifecycle — requirements to commit, and the why behind each phase | **review** | [docs/knowledge-base/agentics/agent-development-pipeline.md](knowledge-base/agentics/agent-development-pipeline.md) |
| Deep-dive into how agents handle visual design — Storybook-first, token integrity, MCP toolchain, verification | **review** | [docs/knowledge-base/agentics/agent-visual-understanding.md](knowledge-base/agentics/agent-visual-understanding.md) |
| Deep-dive into structured prompting patterns for consistent, predictable agent behavior | **review** | [docs/knowledge-base/agentics/structured-prompts.md](knowledge-base/agentics/structured-prompts.md) |
| API response patterns — wrapper vs direct | **review** | [docs/knowledge-base/backend/api-response-patterns.md](knowledge-base/backend/api-response-patterns.md) |
| Advanced backend patterns | **review** | [docs/knowledge-base/backend/backend-advanced-patterns.md](knowledge-base/backend/backend-advanced-patterns.md) |
| Backend architecture patterns | **review** | [docs/knowledge-base/backend/backend-architecture.md](knowledge-base/backend/backend-architecture.md) |
| Authentication & security — auth patterns in the backend | **review** | [docs/knowledge-base/backend/backend-authentication.md](knowledge-base/backend/backend-authentication.md) |
| Cloud database providers | **review** | [docs/knowledge-base/backend/backend-database-cloud.md](knowledge-base/backend/backend-database-cloud.md) |
| PostgreSQL setup & migrations | **review** | [docs/knowledge-base/backend/backend-database-postgres.md](knowledge-base/backend/backend-database-postgres.md) |
| SQLite for local development | **review** | [docs/knowledge-base/backend/backend-database-sqlite.md](knowledge-base/backend/backend-database-sqlite.md) |
| Shared / kernel layer in a modular monolith | **review** | [docs/knowledge-base/backend/backend-shared-kernel-layer.md](knowledge-base/backend/backend-shared-kernel-layer.md) |
| Character-level SRS with reading context | **review** | [docs/knowledge-base/backend/character-level-srs-reading-context.md](knowledge-base/backend/character-level-srs-reading-context.md) |
| Module-level container pattern | retired | [docs/knowledge-base/backend/module-level-containers.md](knowledge-base/backend/module-level-containers.md) |
| Verify hand-written Prisma migrations and hash-gated seed idempotency against the Neon dev branch without destructive cleanup — migrate status/deploy, row-defaults check, seed ×2, verify:counts/pipeline, RUN_DB_WRITE_TESTS integration tests | active | [docs/knowledge-base/backend/neon-dev-db-verification.md](knowledge-base/backend/neon-dev-db-verification.md) |
| Pre-adaptation rules for static/dynamic data separation | **review** | [docs/knowledge-base/backend/pre-adaptation-static-dynamic-separation.md](knowledge-base/backend/pre-adaptation-static-dynamic-separation.md) |
| TypeScript error handling best practices | **review** | [docs/knowledge-base/backend/typescript-error-handling.md](knowledge-base/backend/typescript-error-handling.md) |
| How to verify a dataset claim against the corpus — measure before quoting a syllabus, prove coverage with a fail-verdict check, and prove the gate with a negative fixture | active | [docs/knowledge-base/data/hsk-dataset-verification.md](knowledge-base/data/hsk-dataset-verification.md) |
| How one lexical item carries four independent skill schedules, one learner track, and a syllabus-selected count series | active | [docs/knowledge-base/data/lexical-mastery-spine.md](knowledge-base/data/lexical-mastery-spine.md) |
| Shared data model across packages | active | [docs/knowledge-base/data/shared-data-model.md](knowledge-base/data/shared-data-model.md) |
| Discriminated union state machines with useReducer | **review** | [docs/knowledge-base/frontend/discriminated-union-state-machine.md](knowledge-base/frontend/discriminated-union-state-machine.md) |
| Why Retry after a failed dynamic import() reloads the page | active | [docs/knowledge-base/frontend/failed-dynamic-import-retry.md](knowledge-base/frontend/failed-dynamic-import-retry.md) |
| Focus rings on controls whose input is visually hidden — :has(), the design-audit duplicate-utility rule, and forced-colors survival | **review** | [docs/knowledge-base/frontend/focus-ring-hidden-input.md](knowledge-base/frontend/focus-ring-hidden-input.md) |
| Advanced React patterns | **review** | [docs/knowledge-base/frontend/frontend-advanced-patterns.md](knowledge-base/frontend/frontend-advanced-patterns.md) |
| Data migration & versioning on the frontend | **review** | [docs/knowledge-base/frontend/frontend-data-migration.md](knowledge-base/frontend/frontend-data-migration.md) |
| Frontend development server concepts | **review** | [docs/knowledge-base/frontend/frontend-development-server.md](knowledge-base/frontend/frontend-development-server.md) |
| Frontend modular monolith vs micro frontend | **review** | [docs/knowledge-base/frontend/frontend-modular-monolith.md](knowledge-base/frontend/frontend-modular-monolith.md) |
| React patterns | **review** | [docs/knowledge-base/frontend/frontend-react-patterns.md](knowledge-base/frontend/frontend-react-patterns.md) |
| State management patterns | **review** | [docs/knowledge-base/frontend/frontend-state-management.md](knowledge-base/frontend/frontend-state-management.md) |
| UI & component patterns | **review** | [docs/knowledge-base/frontend/frontend-ui-patterns.md](knowledge-base/frontend/frontend-ui-patterns.md) |
| URL search-param persistence rule | active | [docs/knowledge-base/frontend/frontend-url-search-params.md](knowledge-base/frontend/frontend-url-search-params.md) |
| Hub entity-ID contract | **review** | [docs/knowledge-base/frontend/hub-entity-id-contract.md](knowledge-base/frontend/hub-entity-id-contract.md) |
| Storybook MSW handler factories | **review** | [docs/knowledge-base/frontend/storybook-msw-handlers.md](knowledge-base/frontend/storybook-msw-handlers.md) |
| Strategy pattern on the frontend | active | [docs/knowledge-base/frontend/strategy-pattern-frontend.md](knowledge-base/frontend/strategy-pattern-frontend.md) |
| Infrastructure configuration management | active | [docs/knowledge-base/infrastructure/infra-configuration-management.md](knowledge-base/infrastructure/infra-configuration-management.md) |
| Caching strategies (third-party integrations) | **review** | [docs/knowledge-base/infrastructure/integration-caching.md](knowledge-base/infrastructure/integration-caching.md) |
| Google Cloud services | **review** | [docs/knowledge-base/infrastructure/integration-google-cloud.md](knowledge-base/infrastructure/integration-google-cloud.md) |
| Local-first CQRS for language learning | **review** | [docs/knowledge-base/infrastructure/local-first-cqrs-language-learning.md](knowledge-base/infrastructure/local-first-cqrs-language-learning.md) |
| Adult Mandarin learning roadmap — 4-phase progression framework | **review** | [docs/knowledge-base/learning-theory/adult-mandarin-learning-roadmap.md](knowledge-base/learning-theory/adult-mandarin-learning-roadmap.md) |
| Chinese character structure and radical systems | **review** | [docs/knowledge-base/learning-theory/chinese-character-structure.md](knowledge-base/learning-theory/chinese-character-structure.md) |
| Cognitive science of active recall | **review** | [docs/knowledge-base/learning-theory/cognitive-science-active-recall.md](knowledge-base/learning-theory/cognitive-science-active-recall.md) |
| Gamification psychology in learning applications | **review** | [docs/knowledge-base/learning-theory/gamification-psychology-learning.md](knowledge-base/learning-theory/gamification-psychology-learning.md) |
| Modeling Chinese as a knowledge graph | **review** | [docs/knowledge-base/learning-theory/modeling-chinese-knowledge-graph.md](knowledge-base/learning-theory/modeling-chinese-knowledge-graph.md) |
| Spaced repetition algorithms — SM-2 vs FSRS | **review** | [docs/knowledge-base/learning-theory/spaced-repetition-algorithms.md](knowledge-base/learning-theory/spaced-repetition-algorithms.md) |
| Integrated design strategies for Mandarin vocabulary retention | **review** | [docs/knowledge-base/learning-theory/vocabulary-retention-research.md](knowledge-base/learning-theory/vocabulary-retention-research.md) |
| Central reference for Mandarin language structure | **review** | [docs/knowledge-base/mandarin/mandarin-fundamentals.md](knowledge-base/mandarin/mandarin-fundamentals.md) |
| Agent browser verification practices | **review** | [docs/knowledge-base/practices/agent-browser-verification.md](knowledge-base/practices/agent-browser-verification.md) |
| Async progressive enrichment pattern | **review** | [docs/knowledge-base/practices/async-progressive-enrichment.md](knowledge-base/practices/async-progressive-enrichment.md) |
| Which document holds which information — business vs technical, and how to cross-reference | **review** | [docs/knowledge-base/practices/documentation-patterns.md](knowledge-base/practices/documentation-patterns.md) |
| .NET backend patterns — retired; preserved as historical appendix | retired | [docs/knowledge-base/practices/dotnet-patterns.md](knowledge-base/practices/dotnet-patterns.md) |
| Git workflow & conventions | **review** | [docs/knowledge-base/practices/git-workflow.md](knowledge-base/practices/git-workflow.md) |
| Integration gap diagnosis checklist | **review** | [docs/knowledge-base/practices/integration-gap-diagnosis.md](knowledge-base/practices/integration-gap-diagnosis.md) |
| Planning & estimation strategies | **review** | [docs/knowledge-base/practices/planning-estimation-strategies.md](knowledge-base/practices/planning-estimation-strategies.md) |
| One pure shared decision matrix — the client displays and pre-fills from it, the server validates and recomputes from the same module and never trusts a client-provided track | active | [docs/knowledge-base/practices/single-source-decision-matrix.md](knowledge-base/practices/single-source-decision-matrix.md) |
| SOLID principles for React and TypeScript | **review** | [docs/knowledge-base/practices/solid-principles.md](knowledge-base/practices/solid-principles.md) |
| Storybook story tests via @storybook/addon-vitest | **review** | [docs/knowledge-base/testing/storybook-addon-vitest.md](knowledge-base/testing/storybook-addon-vitest.md) |
| ES modules + testing patterns (Jest/Vitest) | **review** | [docs/knowledge-base/testing/testing-es-modules-vitest.md](knowledge-base/testing/testing-es-modules-vitest.md) |
| Vitest version conflicts in a monorepo | **review** | [docs/knowledge-base/testing/vitest-monorepo-version-conflicts.md](knowledge-base/testing/vitest-monorepo-version-conflicts.md) |

#### Templates

| Purpose | Status | Link |
| --- | --- | --- |
| Central index of all documentation templates and format files | **review** | [docs/templates/README.md](templates/README.md) |
| Prompt templates for HSK-graded reading passage generation via Gemini (Graded Readers passage-generation feature) | **review** | [docs/guides/prompt-templates.md](guides/prompt-templates.md) |
| Conventional Commits message format reference — type(scope): description | active | [docs/templates/commit-message-template.md](templates/commit-message-template.md) |
| Copyable epic business-requirements template | **review** | [docs/templates/epic-business-requirements-template.md](templates/epic-business-requirements-template.md) |
| Copyable epic implementation template | **review** | [docs/templates/epic-implementation-template.md](templates/epic-implementation-template.md) |
| Copyable epic pack README template (docs/epics/epic-NN/README.md) | active | [docs/templates/epic-readme-template.md](templates/epic-readme-template.md) |
| Copyable story business-requirements template | **review** | [docs/templates/story-business-requirements-template.md](templates/story-business-requirements-template.md) |
| Copyable story implementation template | **review** | [docs/templates/story-implementation-template.md](templates/story-implementation-template.md) |
| Copyable story doc template (docs/epics/epic-NN/story-N-M.md) | active | [docs/templates/story-template.md](templates/story-template.md) |

#### Audits

| Purpose | Status | Link |
| --- | --- | --- |
| Full-stack Epic 18 audit report — findings and resolutions | **review** | [docs/audits/epic-18-foundations-audit.md](audits/epic-18-foundations-audit.md) |

#### Automation

| Purpose | Status | Link |
| --- | --- | --- |
| Systematic approach to creating effective structured AI prompts for the project | **review** | [docs/automation/structured-ai-prompts.md](automation/structured-ai-prompts.md) |

#### Visualizations

| Purpose | Status | Link |
| --- | --- | --- |
| epic21 data architecture | **review** | [docs/visualizations/epic21-data-architecture.html](visualizations/epic21-data-architecture.html) |

#### Backend docs

| Purpose | Status | Link |
| --- | --- | --- |
| Backend API reference — 7 domains (auth, health, caching, TTS, AI feedback, errors, env) | active | [apps/backend/docs/api/README.md](../apps/backend/docs/api/README.md) |
| Legacy monolithic API spec — superseded by the per-domain api/ files | superseded | [apps/backend/docs/api-spec.md](../apps/backend/docs/api-spec.md) |
| AI feedback endpoints — Gemini-based error explanations with Redis caching | **review** | [apps/backend/docs/api/ai-feedback.md](../apps/backend/docs/api/ai-feedback.md) |
| Authentication endpoints — register/login at /api/v1/auth | **review** | [apps/backend/docs/api/auth.md](../apps/backend/docs/api/auth.md) |
| Redis-based caching strategy — reduce external API calls and improve response times | **review** | [apps/backend/docs/api/caching.md](../apps/backend/docs/api/caching.md) |
| Environment variables — required (fail-fast) and optional | active | [apps/backend/docs/api/env.md](../apps/backend/docs/api/env.md) |
| Error response format — the unified error structure | **review** | [apps/backend/docs/api/errors.md](../apps/backend/docs/api/errors.md) |
| Health endpoints — /api/v1/live (liveness), /api/v1/ready (dependency readiness), and the legacy /api/v1/health alias | active | [apps/backend/docs/api/health.md](../apps/backend/docs/api/health.md) |
| TTS endpoints — POST /v1/tts | **review** | [apps/backend/docs/api/tts.md](../apps/backend/docs/api/tts.md) |
| Backend modulith architecture — modules, shared infrastructure, layer responsibilities | active | [apps/backend/docs/design.md](../apps/backend/docs/design.md) |

#### Feature docs

| Purpose | Status | Link |
| --- | --- | --- |
| Feature docs index — per-feature design docs (11 of 29 features have a design doc) | active | [apps/frontend/src/features/README.md](../apps/frontend/src/features/README.md) |
| Authentication feature — JWT-based login/register UI | **review** | [apps/frontend/src/features/auth/README.md](../apps/frontend/src/features/auth/README.md) |
| Design spec for login/register pages and JWT token-based authentication UI | **review** | [apps/frontend/src/features/auth/docs/design.md](../apps/frontend/src/features/auth/docs/design.md) |
| Design spec for the slide-up character detail hub (glyph, readings, radicals, mnemonics, common words) | **review** | [apps/frontend/src/features/character-hub/docs/design.md](../apps/frontend/src/features/character-hub/docs/design.md) |
| Design spec for the Dashboard demo (overview) — guest + authenticated landing | active | [apps/frontend/src/features/dashboard/docs/design.md](../apps/frontend/src/features/dashboard/docs/design.md) |
| Design spec for the first-visit start screen, its skipped steps and the listening practice (Epic 52 / Stories 52-2, 52-3) | active | [apps/frontend/src/features/first-visit/docs/design.md](../apps/frontend/src/features/first-visit/docs/design.md) |
| Design doc for the Phase-1 foundations learning path — the Blueprint wizard plus the pinyin/tones/strokes/animations/pictographs reference index | **review** | [apps/frontend/src/features/foundations/docs/design.md](../apps/frontend/src/features/foundations/docs/design.md) |
| Design spec for the goal-router wizard (unrouted since Epic 52 story 52-2, previously at /start) — four steps, shared decision matrix, guest local storage + sign-in handoff, read-only loop previews | active | [apps/frontend/src/features/goal-router/docs/design.md](../apps/frontend/src/features/goal-router/docs/design.md) |
| Quiz feature design spec: layout, strategy architecture, components, tokens and visual acceptance | active | [apps/frontend/src/features/quiz/docs/design.md](../apps/frontend/src/features/quiz/docs/design.md) |
| Design spec for the radicals browser, trees, and detail views (phase 2/3) | **review** | [apps/frontend/src/features/radicals/docs/design.md](../apps/frontend/src/features/radicals/docs/design.md) |
| Design spec for graded readers — passage library, sentence-by-sentence reading, per-sentence audio, progress autosave | active | [apps/frontend/src/features/readers/docs/design.md](../apps/frontend/src/features/readers/docs/design.md) |
| Design spec for strategy-pattern SRS review sessions — flip-card practice across content types | active | [apps/frontend/src/features/review/docs/design.md](../apps/frontend/src/features/review/docs/design.md) |
| Design doc for the simplified / traditional display preference — settings card, identity sync and where conversion applies | active | [apps/frontend/src/features/script-preference/docs/design.md](../apps/frontend/src/features/script-preference/docs/design.md) |
| Design spec for the telemetry feature: the admin KPI reports page at /admin/telemetry, the KpiReport contract it renders, and its guard, state and export behaviour (Epic 47, Stories 47-9 and 47-10) | active | [apps/frontend/src/features/telemetry/docs/design.md](../apps/frontend/src/features/telemetry/docs/design.md) |

#### Shared docs

| Purpose | Status | Link |
| --- | --- | --- |
| Shared presentational component catalog — reusable UI primitives and conventions | **review** | [apps/frontend/src/shared/components/README.md](../apps/frontend/src/shared/components/README.md) |

</details>

<details id="layer-6"><summary>Layer 6 · Agentic System — active · 35 leaves</summary>

#### Instructions

| Purpose | Status | Link |
| --- | --- | --- |
| The WCAG 2.2 floors every component and page must clear, and the one rule each floor implies. Applies to UI files: frontend TSX, CSS and HTML. | active | [.claude/rules/a11y-floor.md](../.claude/rules/a11y-floor.md) |
| Use when writing backend API controllers, services, or error handling. Covers consistent error response format and message conventions. | active | [.claude/rules/backend-error-messages.md](../.claude/rules/backend-error-messages.md) |
| Use when writing or updating a doc under docs/. Covers the leaf front-matter contract, template compliance, and the doc-to-code truth-check. | active | [.claude/rules/documentation-standards.md](../.claude/rules/documentation-standards.md) |
| Use when making API calls from frontend code. Mandates service layer pattern — never call apiClient directly from hooks or components. | active | [.claude/rules/frontend-api-client.md](../.claude/rules/frontend-api-client.md) |
| Where React state and logic belong: the three-layer hierarchy, colocation, service and store placement. Read when building or refactoring a component. | active | [.claude/rules/frontend-component-architecture.md](../.claude/rules/frontend-component-architecture.md) |
| CSS rules for PinyinPal: the token law, the three-file split, and the prohibitions. Read before writing any stylesheet or className. | active | [.claude/rules/frontend-css-styling.md](../.claude/rules/frontend-css-styling.md) |
| Use when building input components with debounce, auto-submit, or timer functionality. Covers edge cases like multi-character input and countdown completion. | active | [.claude/rules/frontend-input-handling.md](../.claude/rules/frontend-input-handling.md) |
| Use when editing Prisma schema, adding database models, changing columns, or running migrations. Covers safety checks and required commands. | active | [.claude/rules/prisma-schema-changes.md](../.claude/rules/prisma-schema-changes.md) |
| Use when creating or modifying quiz modes, quiz strategies, quiz pages, or quiz routing. Covers strategy pattern compliance, routing conventions, and component reuse rules. | active | [.claude/rules/quiz-architecture.md](../.claude/rules/quiz-architecture.md) |
| Use when changing answer grading, tone comparison, or pinyin normalization in quiz or review code. Covers neutral tone 0 and 5, mark and digit insensitive pinyin comparison, per-strategy correctPinyin forms, and never regressing a correct answer. | active | [.claude/rules/quiz-grading-normalization.md](../.claude/rules/quiz-grading-normalization.md) |
| Use when integrating external DOM-manipulating libraries (hanzi-writer, D3, charts, canvas libraries) with React components. Covers ref stability, DOM ownership, and lifecycle coordination. | active | [.claude/rules/react-external-libs.md](../.claude/rules/react-external-libs.md) |
| Storybook is for shared components only. Read before adding or changing a shared component or its story. | active | [.claude/rules/storybook-production-alignment.md](../.claude/rules/storybook-production-alignment.md) |
| Minimum testing requirements per tier: what must be tested, at what level, before a story closes. Read when adding logic, writing tests, or completing a story. | active | [.claude/rules/testing-standards.md](../.claude/rules/testing-standards.md) |
| A theme is a delta overlay over the same semantic token names: no new names, no component overrides, no fork. Applies to the live token layer and the design spec. | active | [.claude/rules/theme-delta.md](../.claude/rules/theme-delta.md) |
| Composition rules for laying out a surface: hierarchy, spacing rhythm, container choice, CTA clarity, density. Read before composing a page or layout surface. | active | [.claude/rules/ui-composition.md](../.claude/rules/ui-composition.md) |
| UIUX mandate and the design-system contract for any UI work: spine first, compose from the registry, every state designed. Read before writing UI code. | active | [.claude/rules/uiux-design-protocol.md](../.claude/rules/uiux-design-protocol.md) |

_16 instruction leaves · 0 on disk._

#### Agents

| Purpose | Status | Link |
| --- | --- | --- |
| Use when: designing system architecture, reviewing technical designs, evaluating architectural tradeoffs, defining tech strategy, or producing implementation plans. | active | [.claude/agents/architect.md](../.claude/agents/architect.md) |
| Use when: building backend APIs, writing NestJS routes/controllers/services/modules, modifying Prisma schema and running migrations, implementing database queries, writing backend tests, performing backend audits, or ensuring database safety. | active | [.claude/agents/backend-engineer.md](../.claude/agents/backend-engineer.md) |
| Review code for convention compliance, architecture violations, dead code, barrel pollution, and hardcoded values. Use when: code review, quality audit, PR review, checking for violations. | active | [.claude/agents/code-reviewer.md](../.claude/agents/code-reviewer.md) |
| Use when: writing or updating BR/implementation docs, creating knowledge base articles or guides, documenting technical challenges, creating verification artifacts, running doc↔code truth-checks, checking template compliance, or auditing documentation for staleness. | active | [.claude/agents/docs-writer.md](../.claude/agents/docs-writer.md) |
| Use when: building frontend UI, writing React components/hooks/stores, creating pages/screens from wireframes, implementing frontend features, writing frontend tests, or auditing frontend code for convention compliance. | active | [.claude/agents/frontend-engineer.md](../.claude/agents/frontend-engineer.md) |
| Use when: running a task through the SOLAR v5 harness - ONE entry point that routes to a repo specialist, or runs an epic as a chain of specialists, threading context between links and reporting one verdict. Also use when the user asks for 'governor', 'v5 run', 'run the chain', 'run the epic'. For an ad-hoc single-agent request, delegate straight to the specialist instead. | active | [.claude/agents/governor-v5.md](../.claude/agents/governor-v5.md) |
| Use when: decoding the user's request into an intent + flow before a SOLAR run (intake only). Governor v5 calls Hermes as the FIRST step of every new task. Also answers 'what would you route this as?'. Do NOT use for executing, coding, or designing — Hermes only classifies. | active | [.claude/agents/hermes.md](../.claude/agents/hermes.md) |
| Use when: researching codebase structure, tracing code paths, finding all usages of a symbol, investigating bugs, collecting context before implementing, or understanding how a feature works. | active | [.claude/agents/investigator.md](../.claude/agents/investigator.md) |
| Use when: specifying the component set for a surface, resolving a need to a spine or shared component, or checking that every visual state is designed before engineering starts. | active | [.claude/agents/uiux-designer.md](../.claude/agents/uiux-designer.md) |

#### Skills

| Purpose | Status | Link |
| --- | --- | --- |
| Adding a quality gate without breaking parity: which skill the row goes in, the npm script, the solar command, and the checks that prove it is runnable. | active | [.claude/skills/add-a-gate/SKILL.md](../.claude/skills/add-a-gate/SKILL.md) |
| Run this skill when auditing backend code. Covers error message format, architecture boundaries, input validation, DI compliance, Prisma safety, test coverage, API contracts, and security. | active | [.claude/skills/backend-audit/SKILL.md](../.claude/skills/backend-audit/SKILL.md) |
| Phase 2 of the lifecycle: build one story — checks, change, verification table, Tier 1 gates, one commit. | active | [.claude/skills/epic-build/SKILL.md](../.claude/skills/epic-build/SKILL.md) |
| Phase 3 of the lifecycle: closing an epic — the surface-by-surface truth-check, Tier 2 gates, the verification table, and the archive batch runbook. | active | [.claude/skills/epic-close/SKILL.md](../.claude/skills/epic-close/SKILL.md) |
| Phase 1: plan an epic — scope, binding text, the epic README + story docs, a design note for UI epics. | active | [.claude/skills/epic-plan/SKILL.md](../.claude/skills/epic-plan/SKILL.md) |
| Run this skill when auditing frontend code — UI, components, pages, or full userflows. Part 1 covers the 12 UIUX fundamentals + the AI-slop checklist (first-class); Parts 2–4 cover architecture & data, verification, and integration so ALL frontend development is audited. Use after implementing a frontend feature, before closing a UI story, or when reviewing any frontend change. | active | [.claude/skills/frontend-audit/SKILL.md](../.claude/skills/frontend-audit/SKILL.md) |
| Tier 1 and Tier 2 quality gates: the numbered gate table every code change, story close, epic close and merge runs, each gate's scope and what it counts, and the notes that decide when a red result is pre-existing debt. Read before a commit, a close or a merge, or when a change needs its gates named. | active | [.claude/skills/quality-gates/SKILL.md](../.claude/skills/quality-gates/SKILL.md) |
| Phase 4 of the lifecycle: shipping an epic as one pull request — the thin template sections filled from the close record, commit-level review and a green CI exit gate. | active | [.claude/skills/ship-pr/SKILL.md](../.claude/skills/ship-pr/SKILL.md) |

#### Control plane

| Purpose | Status | Link |
| --- | --- | --- |
| Operational playbook for AI agents — quick start, architecture, rule index | active | [.claude/rules/agent-instructions.md](../.claude/rules/agent-instructions.md) |
| Visualized dev flow — generation stages, verification, gates | active | [docs/guides/dev-flow-visualization.html](guides/dev-flow-visualization.html) |

</details>

<details id="layer-7"><summary>Layer 7 · Working / Evidence — active · 1 leaves</summary>

| Purpose | Status | Link |
| --- | --- | --- |
| Verification artifacts — gate results, browser checks, proposals | — | [verification-artifacts/README.md](../verification-artifacts/README.md) |

</details>


## Coverage scoreboard (A1–A10)

Full-system documentation coverage per area. Detail + doc-debt queue live in the [coverage ledger](coverage.md).

| Area | Documented | Partial | Undocumented | Active | Deep-link |
| --- | --- | --- | --- | --- | --- |
| A1 Frontend Features | 8 | 4 | 23 | 35 | [coverage.md](coverage.md#a1) |
| A2 Frontend Pages | 37 | 0 | 0 | 37 | [coverage.md](coverage.md#a2) |
| A3 Frontend Shared | 1 | 1 | 11 | 13 | [coverage.md](coverage.md#a3) |
| A4 Backend Modules | 24 | 13 | 1 | 38 | [coverage.md](coverage.md#a4) |
| A5 Backend Shared / Infra | 8 | 0 | 0 | 8 | [coverage.md](coverage.md#a5) |
| A6 Packages | 0 | 0 | 4 | 4 | [coverage.md](coverage.md#a6) |
| A7 Content / Data | 0 | 9 | 0 | 9 | [coverage.md](coverage.md#a7) |
| A8 Infra | 2 | 0 | 0 | 2 | [coverage.md](coverage.md#a8) |
| A9 Tooling / Scripts | 0 | 2 | 0 | 2 | [coverage.md](coverage.md#a9) |
| A10 Agentic / Dev-Flow | 36 | 7 | 0 | 43 | [coverage.md](coverage.md#a10) |

## Flags

- ⚠️ backend/docs/design.md count-truth: declares 37/38 modules (missing: session-run)
- ⚠️ shared/components/README.md lists 7 of 45 shared components — stale
- ⚠️ A1 auth: review (2026-07-20 > 6 weeks)
- ⚠️ A1 character-hub: review (2026-07-22 > 6 weeks)
- ⚠️ A1 foundations: review (2026-10-30 > 6 weeks)
- ⚠️ A1 radicals: review (2026-07-08 > 6 weeks)
- ⚠️ A3 components: review (2026-08-18 > 6 weeks)
- ⚠️ A10 conventions/api-client: review (2026-08-07 > 6 weeks)
- ⚠️ A10 conventions/backend: review (2026-09-03 > 6 weeks)
- ⚠️ A10 conventions/data-import-scripts: review (2026-07-24 > 6 weeks)
- ⚠️ A10 conventions/naming-standards: review (2026-06-08 > 6 weeks)
- ⚠️ A10 conventions/security: review (2026-06-07 > 6 weeks)
- ⚠️ A10 conventions/state-management: review (2026-06-03 > 6 weeks)
- ⚠️ A10 dev-flow-visualization.html: review (2026-08-18 > 6 weeks)
- ⚠️ features/README.md declares a docs/ per-feature convention; 23 feature(s) lack docs/design.md (assistant, audio-first, bridge, chengyu, content-plan, exam-prep, explain, focus, grammar, hsk, lexical-hub, library, made-for-you, phonetic-clusters, progress, quick-test, session, speaking, speaking-guardrail, today, tone-gate, word-hub, writing-practice)
<!-- /system-map:generated -->
