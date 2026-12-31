---
purpose: Get the app running locally
status: active
last-verified: 2026-12-31
type: guide
audience: new-dev
---

# Quick Start Guide

**Last Updated:** December 31, 2026
**Purpose:** Get the app running locally
**Audience:** New developers getting started

> **When to read this:** When you set up the project for the first time.

---

## Prerequisites

- **Node.js:** v24+ (check: `node --version`)
- **Git**
- **GitHub token** with `read:packages`, for the private `@coji831` packages
- Docker (for the local database) or a PostgreSQL database, and Google Cloud credentials (see [Environment Setup](./environment-setup.md))

---

## Setup

### 1. Clone and install

```bash
git clone https://github.com/coji831/mandarin-vite-react-ts.git
cd mandarin-vite-react-ts
export NPM_TOKEN=<your token>   # PowerShell: $env:NPM_TOKEN="<your token>"
npm install
```

### 2. Create `.env.local`

```bash
cp .env.example .env.local
```

Fill in every uncommented line. The backend stops at startup and lists whatever is missing. On Windows, with access to the project's non-production accounts, `.\scripts\setup-local-env.ps1` fills the gaps for you.

For a database on your own machine run `npm run db:local` (Docker): it starts, migrates and seeds it, and
commands use it until `npm run db:local -- off`.

### 3. Start

```bash
npm run dev
```

The web app is at `http://localhost:5173` and the API at `http://localhost:3001`. The web app calls the address in `VITE_API_URL` directly; there is no dev proxy.

---

## Basic Commands

```bash
npm run dev          # Frontend and backend
npm test             # Changed-scope tests
npm run test:full    # Full test suite
npm run build        # Build all workspaces
```

---

## Next Steps

- [Project Overview](./project-overview.md): layout and where to put code
- [Backend Development Guide](../setup/backend-development.md)
- [Frontend Development Guide](../setup/frontend-development.md)
- [System Architecture](../../architecture.md)

## Troubleshooting

See the [Troubleshooting Guide](../operations/troubleshooting.md).
