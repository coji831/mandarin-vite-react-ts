---
purpose: "High-level overview of the monorepo structure, tech stack, and development workflow"
status: active
last-verified: 2026-12-25
type: guide
---

# Project Overview

**Last Updated:** December 25, 2026
**Purpose:** High-level overview of the monorepo structure, tech stack, and development workflow
**Audience:** New developers joining the project

> **When to read this:** When you're new to the project and need to understand how the monorepo is organized and where to find things.

---

## Tech Stack

| Layer          | Technology                                        | Purpose                                          |
| -------------- | ------------------------------------------------- | ------------------------------------------------ |
| **Frontend**   | React + TypeScript (Vite)                         | UI components, state management, routing         |
| **Backend**    | NestJS 11 (Express platform adapter) + TypeScript | REST API, authentication, business logic         |
| **Database**   | PostgreSQL + Prisma ORM                           | Data persistence, migrations, type-safe queries  |
| **Cache**      | Redis (optional)                                  | TTS caching, conversation caching, rate limiting |
| **Auth**       | JWT (access + refresh tokens)                     | Cookie-based authentication                      |
| **Deployment** | Railway (one service: API and web app)            | Production hosting                               |

---

## Monorepo Layout

```
mandarin-vite-react-ts/
├── apps/
│   ├── frontend/          # React + Vite SPA (port 5173)
│   │   ├── src/
│   │   │   ├── features/  # Feature modules (assistant, audio-first, auth, bridge, character-hub, chengyu, content-plan, dashboard, exam-prep, explain, foundations, goal-router, grammar, lexical-hub, library, made-for-you, phonetic-clusters, progress, quiz, radicals, readers, review, script-preference, speaking, speaking-guardrail, telemetry, tone-gate, word-hub, writing-practice)
│   │   │   ├── shared/
│   │   │   │   ├── components/  # Shared UI components
│   │   │   │   ├── hooks/       # Shared custom hooks
│   │   │   │   ├── api/         # API client and service layer
│   │   │   │   └── utils/      # Utility functions
│   │   │   ├── pages/     # Page-level components
│   │   │   ├── router/    # Route definitions
│   │   │   └── styles/    # Global CSS variables
│   │   └── public/data/vocabulary/   # HSK vocabulary CSV files (legacy, not read at runtime — no references in src)
│   └── backend/           # NestJS 11 API server (port 3001)
│       ├── src/
│       │   ├── nest/      # NestJS shell — bootstrap, app.module, guards, filters (production entry)
│       │   ├── modules/   # Business modules (activity, ai, assistant, audio, audit, auth, bridge, carryover-weight, characters, chengyu, curriculum-hsk-admin, exam-prep, foundations, goal-router, grammar, health, mnemonics, observability, phonetic-clusters, pivot, preferences, progression, quiz, radicals, readers, release-flags, retrieval, review, speaking-guardrail, speech-scoring, study, telemetry, tone-gate, words)
│       │   └── shared/    # Cross-cutting: infrastructure, middleware, config, utils
│       └── prisma/        # Schema, migrations, seeds
├── packages/
│   ├── shared-types/      # TypeScript types shared across apps
│   ├── shared-utils/      # Shared utility functions
│   ├── srs-core/          # FSRS scheduling, shared by both apps
│   └── shared-constants/  # Constants shared across apps
├── docs/
│   ├── guides/            # Setup, conventions, testing, operations
│   ├── knowledge-base/    # Deep dives, patterns, architecture
│   └── templates/         # BR and implementation templates
└── content/               # Mandarin reference data (characters, radicals, pinyin, etc.)
```

---

## Key Commands

| Command                           | Description                                         |
| --------------------------------- | --------------------------------------------------- |
| `npm install`                     | Install all workspace dependencies                  |
| `npm run dev`                     | Start frontend (5173) + backend (3001) concurrently |
| `npm test`                        | Run changed-scope tests (Vitest only — no Jest)     |
| `npm run test:full`               | Run the full test suite                             |
| `npm run typecheck`               | Type-check all workspaces                           |
| `npm run lint`                    | Run ESLint across the monorepo                      |
| `npm run format`                  | Format all workspaces with Prettier                 |
| `npm run design-audit`            | Audit CSS/TSX against design tokens                 |
| `npm run check:registry-stories`  | Verify component registry vs Storybook stories      |
| `npm run check:module-boundaries` | Enforce shared→features/modules direction rule      |
| `npm run build`                   | Build all packages and apps                         |

---

## Where to Put Code

| What                     | Where                                                                            |
| ------------------------ | -------------------------------------------------------------------------------- |
| Frontend feature         | `apps/frontend/src/features/<feature>/`                                          |
| Character Hub feature    | `apps/frontend/src/features/character-hub/`                                      |
| Shared UI component      | `apps/frontend/src/shared/components/`                                           |
| Backend route/controller | `apps/backend/src/modules/<name>/nest/` (NestJS shell: `apps/backend/src/nest/`) |
| Backend service          | `apps/backend/src/modules/<name>/services/` or `use-cases/`                      |
| Shared types             | `packages/shared-types/src/`                                                     |
| Documentation            | `docs/guides/` or `docs/knowledge-base/`                                         |

---

## Reading Path

New developers should follow this path:

1. **[Quickstart](./quickstart.md)** — Get the app running locally
2. **This document** — Understand the monorepo structure
3. **[Environment Setup](./environment-setup.md)** — Configure environment variables
4. **[Frontend Development](../setup/frontend-development.md)** — Frontend architecture and patterns
5. **[Backend Development](../setup/backend-development.md)** — Backend architecture and setup
6. **[Conventions](../conventions/frontend.md)** — Coding standards and naming rules

- **Git:** v2.30+ (check: `git --version`)

---

## 🚀 Frontend Setup

See [quickstart.md](./quickstart.md) for setup instructions — clone, install, and start the dev server in 5 minutes.

## Basic Commands

```bash
# Development
npm run dev              # Start frontend (localhost:5173)

# Testing
npm test                 # Run changed-scope tests

# Production
npm run build           # Build for production
npm run preview         # Preview production build
```

---

## Next Steps

### Need Backend Development?

- **Run Local Backend:** See [Backend Development Guide](../setup/backend-development.md) for 10-minute backend setup

### Learn the Codebase

- **System Architecture:** [docs/architecture.md](../../architecture.md)
- **Frontend Architecture:** [apps/frontend/README.md](../../../apps/frontend/README.md)

### Explore Topics

- **Vite Configuration:** [Vite Setup Guide](../setup/vite.md)
- **Testing:** [Frontend Testing Guide](../testing/frontend.md) | [Backend Testing Guide](../testing/backend.md)
- **Frontend Conventions:** [Frontend Conventions](../conventions/frontend.md)
- **Git Workflow:** [Git Conventions](../conventions/git.md)

---

## Troubleshooting

### Port 5173 already in use

```bash
# Windows
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

### Module not found errors

```bash
npm install
```

### Changes not appearing

Press `Ctrl+Shift+R` (hard refresh) in browser

### More Issues?

See [Troubleshooting Guide](../operations/troubleshooting.md) for comprehensive solutions.

---

**You're all set! Start exploring the codebase.**
