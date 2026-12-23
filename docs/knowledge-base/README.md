---
purpose: "Area index for deep-dive concepts, patterns, and reference materials"
status: active
last-verified: 2026-12-23
type: area-index
---

# Knowledge Base

**Last Updated:** December 23, 2026

Central repository for deep-dive concepts, patterns, and reference materials.

## Agent Operations (Agentics)

| Article                                                                | Description                                        | Source Material                                               |
| ---------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------- |
| [Agent Development Pipeline](./agentics/agent-development-pipeline.md) | Full 9-step dev lifecycle for AI coding agents     | `agent-instructions.md`, `docs/guides/operations/workflow.md` |
| [Agent Visual Understanding](./agentics/agent-visual-understanding.md) | Storybook-first, token integrity, MCP toolchain    | `docs/guides/design/design-reasoning.md`                      |
| [Structured AI Prompts](./agentics/structured-prompts.md)              | `[TASK][CONTEXT][PARAMETERS][OUTPUT][CONSTRAINTS]` | `docs/automation/structured-ai-prompts.md`                    |

## Frontend

| Article                                                                               | Description                                                            |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [React Patterns](./frontend/frontend-react-patterns.md)                               | Context API, Router, component patterns                                |
| [State Management](./frontend/frontend-state-management.md)                           | Normalized state, reducer composition                                  |
| [UI & Component Patterns](./frontend/frontend-ui-patterns.md)                         | Card grids, search/filter, responsive design, external library canvas  |
| [Advanced Patterns](./frontend/frontend-advanced-patterns.md)                         | HTTP client interceptors, error boundaries, performance                |
| [Data Migration](./frontend/frontend-data-migration.md)                               | State migration strategies                                             |
| [Development Server](./frontend/frontend-development-server.md)                       | Vite proxy, HMR, HTTPS setup                                           |
| [Modular Monolith](./frontend/frontend-modular-monolith.md)                           | Frontend architecture patterns                                         |
| [Strategy Pattern (Frontend)](./frontend/strategy-pattern-frontend.md)                | Quiz/review strategy implementations                                   |
| [Focus Rings With a Hidden Input](./frontend/focus-ring-hidden-input.md)              | `:has()` rings, the design-audit duplicate-utility rule, forced-colors |
| [Discriminated Union State Machines](./frontend/discriminated-union-state-machine.md) | Type-safe UI state machines with `useReducer`                          |
| [Storybook MSW Handlers](./frontend/storybook-msw-handlers.md)                        | DRY MSW handler factories for every story state                        |
| [URL Search-Param Persistence Rule](./frontend/frontend-url-search-params.md)         | Route-scoped URL sub-state, replace/push, shareable deep links         |
| [Retrying a Failed Dynamic Import](./frontend/failed-dynamic-import-retry.md)         | Why Retry reloads the page                                             |
| [Hub Entity-ID Contract](./frontend/hub-entity-id-contract.md)                        | content_id vs glyph-keyed hub/API entity identifiers                   |

## Backend

| Article                                                                                      | Description                                                       |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [Architecture](./backend/backend-architecture.md)                                            | Modulith Architecture, CORS, error handling                       |
| [Advanced Patterns](./backend/backend-advanced-patterns.md)                                  | Dependency injection, service patterns                            |
| [Authentication](./backend/backend-authentication.md)                                        | JWT, refresh tokens, security                                     |
| [API Response Patterns](./backend/api-response-patterns.md)                                  | Consistent API response format                                    |
| [Shared Kernel Layer](./backend/backend-shared-kernel-layer.md)                              | Cross-cutting concerns                                            |
| [PostgreSQL Setup](./backend/backend-database-postgres.md)                                   | Local PostgreSQL, Prisma migrations                               |
| [Cloud Database Providers](./backend/backend-database-cloud.md)                              | Connection pooling, Supabase, Railway                             |
| [SQLite for Local Dev](./backend/backend-database-sqlite.md)                                 | Lightweight alternative                                           |
| [TypeScript Error Handling](./backend/typescript-error-handling.md)                          | Error types, handling patterns                                    |
| [Character-Level SRS with Reading Context](./backend/character-level-srs-reading-context.md) | Polyphone handling, WordStudyContext pattern                      |
| [Pre-Adaptation Rules](./backend/pre-adaptation-static-dynamic-separation.md)                | Content IDs, version, metadata, file-per-entity, review_log       |
| [Module-Level Containers](./backend/module-level-containers.md)                              | Per-module DI containers vs monolithic composition root           |
| [Neon Dev-Branch DB Verification](./backend/neon-dev-db-verification.md)                     | Hand-written migration + seed-idempotency proof on the dev branch |

## Learning Theory

| Article                                                                                    | Description                        |
| ------------------------------------------------------------------------------------------ | ---------------------------------- |
| [Adult Mandarin Learning Roadmap](./learning-theory/adult-mandarin-learning-roadmap.md)    | Structured learning path           |
| [Chinese Character Structure](./learning-theory/chinese-character-structure.md)            | Radicals, decomposition, mnemonics |
| [Cognitive Science of Active Recall](./learning-theory/cognitive-science-active-recall.md) | Retrieval practice, testing effect |
| [Gamification Psychology](./learning-theory/gamification-psychology-learning.md)           | Motivation, feedback loops         |
| [Spaced Repetition Algorithms](./learning-theory/spaced-repetition-algorithms.md)          | FSRS, SM-2, interval calculations  |
| [Vocabulary Retention Research](./learning-theory/vocabulary-retention-research.md)        | Research findings                  |

| [Modeling Chinese as a Knowledge Graph](./learning-theory/modeling-chinese-knowledge-graph.md) | Nodes (radicals/chars/words) and edges (composition, synonymy) |

## Infrastructure

| Article                                                                        | Description                                |
| ------------------------------------------------------------------------------ | ------------------------------------------ |
| [Configuration Management](./infrastructure/infra-configuration-management.md) | Environment strategies, validation         |
| [Deployment](./infrastructure/infra-deployment.md)                             | CI/CD, Railway, Vercel                     |
| [Caching](./infrastructure/integration-caching.md)                             | Redis, response caching strategies         |
| [Google Cloud Integration](./infrastructure/integration-google-cloud.md)       | TTS, Storage                               |
| [Local-First CQRS](./infrastructure/local-first-cqrs-language-learning.md)     | Static content vs dynamic event separation |

## Testing

| Article                                                                      | Description                                                 |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------- |
| [Vitest + ES Modules](./testing/testing-es-modules-vitest.md)                | Vitest configuration for ESM (covers Epics 13/14 migration) |
| [Monorepo Version Conflicts](./testing/vitest-monorepo-version-conflicts.md) | Diagnosing Vite/Vitest version issues                       |
| [Storybook Tests via Vitest](./testing/storybook-addon-vitest.md)            | Running Storybook stories with `@storybook/addon-vitest`    |

## Practices

| Article                                                                       | Description                                                                                                                   |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [SOLID Principles](./practices/solid-principles.md)                           | OOP design principles                                                                                                         |
| [Documentation Patterns](./practices/documentation-patterns.md)               | Concise visual docs                                                                                                           |
| [Git Workflow](./practices/git-workflow.md)                                   | Branching, commit conventions                                                                                                 |
| [Planning & Estimation](./practices/planning-estimation-strategies.md)        | Story estimation techniques                                                                                                   |
| [.NET Patterns](./practices/dotnet-patterns.md)                               | ⚠️ RETIRED — .NET migration reference (retired with the epic-24 re-scope to NestJS shell, 2026-08-17)                         |
| [Integration Gap Diagnosis](./practices/integration-gap-diagnosis.md)         | 3-gap checklist for frontend-backend integration                                                                              |
| [Async Progressive Enrichment](./practices/async-progressive-enrichment.md)   | Lazy per-item enrichment so base data never blocks render                                                                     |
| [Agent Browser Verification](./practices/agent-browser-verification.md)       | Playwright/Storybook verification: small surgical runs, trust-disk-over-return, UTF-8-safe PowerShell I/O, MSW/axios pitfalls |
| [Single-Source Decision Matrix](./practices/single-source-decision-matrix.md) | One pure shared matrix: client displays, server validates and recomputes                                                      |

## Data

| Article                                                        | Description                                                        |
| -------------------------------------------------------------- | ------------------------------------------------------------------ |
| [Shared Data Model](./data/shared-data-model.md)               | Content, progress, and junction entities across epics              |
| [HSK Dataset Verification](./data/hsk-dataset-verification.md) | Measuring the corpus before quoting a syllabus; fail-verdict gates |

## Related

See [docs/README.md](../README.md) for the complete docs index.
