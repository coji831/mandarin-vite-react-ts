# PinyinPal: A Modern Mandarin Learning App 🇨🇳

**Repository:** `mandarin-vite-react-ts`

PinyinPal is an interactive web application designed to help new learners master the fundamentals of Mandarin Chinese, with a specific focus on pinyin, tones, and character recognition. This project is built using modern web technologies to create a fast, responsive, and engaging learning experience.

## ✨ Key Features

- **Quiz System:** Daily review quizzes with spaced repetition algorithm for optimal retention.
- **Progress Tracking:** Unified spaced repetition supporting both flashcard confidence ratings and quiz results.
- **Gamification:** Study streak data model with a Progress page placeholder (no gamification API yet).
- **Review System (SRS):** Spaced repetition with flip-card review for pinyin, tones, radicals, character-radical and HSK 1–2 words; the Standard HSK surfaces carry the writing-subset line (100 characters, 80% recognition).
- **Mnemonic Stories (AI-Generated):** AI-powered mnemonic stories to help remember character meanings and readings, with manual editing and 30-day cached generation.
- **Audio & TTS Integration:** Robust service layer with Google Cloud TTS backend and browser TTS fallback for reliability.
- **Multi-User Support:** Per-user progress tracking with database persistence and cross-device synchronization via backend API.
- **Character Hub:** Deep character detail view with identity card, radical decomposition, common words, and AI-powered mnemonic stories.
- **Radicals:** Radical browser with detail cards and dual radical/phonetic trees.
- **Phonetic Clusters:** DB-driven phonetic family browsing with HSK filtering.
- **Graded Readers:** Passage browsing/reading, reading sessions, bookmarks, and in-text word lookup.
- **Grammar Pattern Library:** DB-driven searchable reference of 153 authored grammar patterns (148 HSK 1–2) with HSK/phase filtering, example-sentence TTS audio, and character cross-linking via the LexicalHub.
- **Word Hub:** Word detail panel with definitions, HSK level, and measure words (量词).
- **Lexical Hub:** Entity overlay hosting character and word detail panels, openable from anywhere.
- **Goal Router:** three-question track-selection wizard at `/start` that sets the learning track and weekly study-hour target; guests save the choice on the device with a sign-in handoff; the preview step reads `GET /v1/goal-router/preview` and shows the real `standard_hsk` and `fast_casual` loop previews (a null slot shows an honest per-slot empty state).
- **Unified Navigation & Account:** five tabs (Today, Read, Speak, HSK, Progress) as a left rail on wide screens and a bottom bar on narrow ones, a top-bar Menu sheet (Library, Assistant, Settings, plus sign-in and account creation for guests), and shareable search-param deep links.
- **Performance-Optimized State:** Zustand stores with scoped selectors for shared UI state and feature session state (auth keeps a React Context).

## 🛠️ Tech Stack

| Layer          | Technology                                  |
| -------------- | ------------------------------------------- |
| **Frontend**   | React + TypeScript (Vite)                   |
| **Backend**    | Node.js + NestJS (Express platform adapter) |
| **Database**   | PostgreSQL (Neon) + Prisma                  |
| **Cache**      | Redis (Upstash)                             |
| **Auth**       | JWT with httpOnly cookies                   |
| **APIs**       | Google Cloud TTS, Gemini AI                 |
| **Deployment** | Railway (one service: API and web app)      |

> **Detailed breakdown:** See [Project Overview](docs/guides/getting-started/project-overview.md#tech-stack)

## 🚀 Quick Start

You need Node.js 24 or later and a GitHub token with `read:packages` for the private `@coji831` packages.

```bash
git clone https://github.com/coji831/mandarin-vite-react-ts.git
cd mandarin-vite-react-ts
export NPM_TOKEN=<your token>   # PowerShell: $env:NPM_TOKEN="<your token>"
npm install
cp .env.example .env.local      # then fill it in, see Environment Variables below
npm run db:local                # optional, needs Docker: a local database with test accounts
npm run dev                     # Frontend: http://localhost:5173  Backend: http://localhost:3001
```

> **Full setup guide:** See [Project Overview → Quick Start](docs/guides/getting-started/project-overview.md) for environment configuration, database setup, and troubleshooting.

### Useful Commands

| Command                           | Description                                                   |
| --------------------------------- | ------------------------------------------------------------- |
| `npm run dev`                     | Start frontend + backend                                      |
| `npm run db:local`                | Local database and Redis in Docker; `-- off` to stop using it |
| `npm run env:doctor`              | Show which database and services a command would use          |
| `npm run verify:pr`               | Everything CI checks, before a push                           |
| `npm run dev:frontend`            | Frontend only                                                 |
| `npm run dev:backend`             | Backend only                                                  |
| `npm run build`                   | Build all workspaces                                          |
| `npm run build:frontend`          | Build frontend only (type-check + bundle)                     |
| `npm test`                        | Run changed-scope tests                                       |
| `npm run test:full`               | Run the full test suite                                       |
| `npm run typecheck`               | Type-check all workspaces                                     |
| `npm run lint`                    | Lint all workspaces (0 errors required)                       |
| `npm run format`                  | Format all workspaces                                         |
| `npm run design-audit`            | Audit CSS/TSX against design tokens                           |
| `npm run check:registry-stories`  | Verify component registry vs Storybook stories                |
| `npm run check:module-boundaries` | Enforce shared→features/modules direction rule                |

## 🗺️ Future Vision & Roadmap

This project is more than just a Mandarin learning tool; it's designed with scalability and future growth in mind.

**Completed Milestones:**

- ✅ **Multi-User Architecture:** Production-ready backend with authentication, database persistence, and Redis caching
- ✅ **Cross-Device Sync:** Users can access their progress from any device via JWT authentication

**Next Steps:**

- **Polyglot Expansion:** The core architecture is being built to easily support the addition of other languages, allowing PinyinPal to become a multi-language learning platform.
- **Micro-Frontend Conversion:** We plan to explore converting the application into a micro-frontend architecture. This would allow different features (e.g., flashcards, tone drills) to be developed and deployed independently, making the project more robust and maintainable for a larger community.

## 📁 Project Structure

This project uses a **monorepo structure** with npm workspaces:

```
mandarin-vite-react-ts/
├── apps/
│   ├── frontend/          # React + Vite (port 5173)
│   └── backend/           # NestJS 11 API (port 3001)
├── packages/
│   ├── shared-types/      # Shared TypeScript types
│   ├── srs-core/          # Spaced repetition scheduling (FSRS), shared by both apps
│   ├── shared-utils/      # Shared utilities
│   └── shared-constants/  # Shared constants
├── content/               # Mandarin reference data (characters, radicals, pinyin, tones)
├── docs/                  # Architecture, guides, KB, BRs
├── scripts/               # Repo checks and setup scripts
├── tools/                 # Design audit and lint tools
└── infra/                 # Terraform for Google projects, buckets and Neon
```

### Workspaces

| Package                      | Location                     | Purpose                     |
| ---------------------------- | ---------------------------- | --------------------------- |
| `@mandarin/frontend`         | `apps/frontend/`             | React + Vite SPA            |
| `@mandarin/backend`          | `apps/backend/`              | NestJS 11 API server        |
| `@mandarin/shared-types`     | `packages/shared-types/`     | TypeScript type definitions |
| `@mandarin/srs-core`         | `packages/srs-core/`         | FSRS scheduling             |
| `@mandarin/shared-utils`     | `packages/shared-utils/`     | Shared utility functions    |
| `@mandarin/shared-constants` | `packages/shared-constants/` | Shared constants            |

> **Detailed structure:** See [Project Overview → Monorepo Layout](docs/guides/getting-started/project-overview.md#monorepo-layout) for full directory tree.

## 📚 Documentation

- [System Overview](docs/architecture.md)
- [Code Conventions](docs/guides/references/code-conventions.md)
- [Backend Conventions](docs/guides/conventions/backend.md)
- [Frontend Conventions](docs/guides/conventions/frontend.md)
- [Development & Documentation Workflow](docs/guides/operations/workflow.md)
- [Business Requirements (Epics, Stories, PRs)](docs/business-requirements/README.md)
- [Technical Implementation Details](docs/issue-implementation/README.md)
- Feature Design
  - [Character Hub](apps/frontend/src/features/character-hub/docs/design.md)
  - [Foundations](apps/frontend/src/features/foundations/docs/design.md)
  - [Radicals](apps/frontend/src/features/radicals/docs/design.md)
  - [Dashboard](apps/frontend/src/features/dashboard/docs/design.md)
  - [Readers](apps/frontend/src/features/readers/docs/design.md)

## 🔧 Environment Variables

This project uses a **single `.env.local` file at the project root** for both frontend and backend configuration.

`.env.example` lists every variable: an uncommented line is one you set. Copy it and fill it in:

```bash
cp .env.example .env.local
```

With access to the project's non-production accounts, this fills in only what is missing (Windows; sign-ins are listed at the top of the script):

```powershell
.\scripts\setup-local-env.ps1
```

> **Full variable reference:** See [Environment Setup Guide](docs/guides/getting-started/environment-setup.md) for all required and optional variables, including database, auth, Redis, and Google Cloud configuration.

> **Integration tests** (`npm run test:integration` in `apps/backend`) use `TEST_DATABASE_URL`, a disposable database, never the dev branch: the local one after `npm run db:local`, otherwise the Neon `test` branch. See [Test Database](docs/guides/setup/database.md#test-database-neon-branch-test).

## 🤝 Contributing

We welcome contributions! Please follow these guidelines:

1. **Code Conventions:** Follow patterns in [Code Conventions Guide](docs/guides/conventions/backend.md)
2. **Git Workflow:** Use Conventional Commits as described in [Git Convention Guide](docs/guides/conventions/git.md)
3. **Documentation:** Update relevant docs when making changes
4. **Testing:** Add tests for new features and bug fixes

For detailed workflow, see [Workflow Guide](docs/guides/operations/workflow.md).

## 🚀 Deployment

Production is [pinyin-pal.com](https://pinyin-pal.com): one Railway service serving the API and the web
app, deployed by hand with `railway up`. See the [Deployment Guide](docs/guides/operations/deployment.md).

## 📄 License

This project is licensed under the MIT License.
