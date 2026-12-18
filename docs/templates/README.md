---
purpose: Central index of all documentation templates and format files
status: active
last-verified: 2026-08-02
type: area-index
---

# Centralized Conventional Templates & Format Files

**Last Updated:** August 2, 2026

This folder contains the single source of truth for all documentation templates and format files used in this project.

## Purpose

- Centralizes all templates for business requirements, implementation, conventions, and workflow.
- Ensures consistency and maintainability across all documentation.

## Usage Instructions

- Always use the templates in this folder when creating new business requirements, implementation docs, or updating workflow/conventions.
- Do not use or reference templates from any other location — with one platform exception: the Pull Request template lives at `.github/PULL_REQUEST_TEMPLATE.md` (GitHub auto-loads only that path) and is indexed here for completeness.

## Template Index

Epics 31 and later use the epic pack (see `docs/epics/README.md`): an epic README and one story doc per
story. The business-requirements / implementation pair below is the record for epics 27-30 only.

- [Epic Pack README Template](epic-readme-template.md) — `docs/epics/epic-NN/README.md`
- [Story Doc Template](story-template.md) — `docs/epics/epic-NN/story-N-M.md`
- [Business Requirements Epic Template](epic-business-requirements-template.md) — epics 27-30 record
- [Business Requirements Story Template](story-business-requirements-template.md) — epics 27-30 record
- [Implementation Epic Template](epic-implementation-template.md) — epics 27-30 record
- [Implementation Story Template](story-implementation-template.md) — epics 27-30 record
- [Commit Message Template](commit-message-template.md)
- [Pull Request Template](../../.github/PULL_REQUEST_TEMPLATE.md) — platform-housed (GitHub auto-loads only that path); indexed here for completeness

## Related Guides

- [Documentation Patterns (Business Requirements)](../knowledge-base/practices/documentation-patterns.md#business-requirements-format)

- [Workflow Checklist](../guides/operations/workflow.md)
- [Git Conventions & Branch Strategy](../guides/conventions/git.md)
- [Frontend Conventions](../guides/conventions/frontend.md)
- [Backend Conventions](../guides/conventions/backend.md)
- [SOLID Principles](../knowledge-base/practices/solid-principles.md)

## AI & Workflow Resources

- [Copilot Instructions](../../.claude/rules/copilot-instructions.md) – Primary AI operational playbook
  - Story-Level Development Workflow
  - Automation Protocol (trigger: "refer #file:automation")
  - Quality Gates & Alignment Checklists
- [Structured AI Prompts Guide](../automation/structured-ai-prompts.md) – Detailed prompt catalog with examples

- Main README files for navigation:
  - Project root: `README.md`
  - Features: `src/features/README.md`, `src/features/mandarin/README.md`
  - Docs: `docs/README.md`, `docs/business-requirements/README.md`, `docs/issue-implementation/README.md`
  - Epics: All epic folders contain a `README.md`

---

**How to Use:**

- Reference this file when starting new epics, stories, or implementation docs
- Link to the correct template/format file in PRs, documentation, and AI prompts
- Update this file whenever a new template or format file is added
