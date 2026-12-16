---
purpose: "Area index for agent-operations articles — development pipeline, design workflows, tooling, prompting"
status: active
last-verified: 2026-07-20
type: area-index
---

# AI Agent Operations Guide

**Last Updated:** 2026-07-20

Central catalog for how AI coding agents operate in this project — the development pipeline, design workflows, tooling, and prompting patterns.

This section consolidates agent-operation knowledge that was previously scattered across verification artifacts, proposals, automation docs, and guide files. Each article below is a conceptual deep-dive into a specific aspect of agent operations.

---

## Articles

| Article                                                       | Description                                                                  | Source Material                                                 |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------- |
| [Agent Development Pipeline](./agent-development-pipeline.md) | Full lifecycle: Context → Review → Plan → Implement → Verify → Test → Gates  | `copilot-instructions.md`, `docs/guides/operations/workflow.md` |
| [Agent Visual Understanding](./agent-visual-understanding.md) | How agents handle visual design: Storybook-first, token integrity, MCP tools | `docs/guides/design/design-reasoning.md`                        |
| [Structured AI Prompts](./structured-prompts.md)              | `[TASK][CONTEXT][PARAMETERS][OUTPUT][CONSTRAINTS]` template and examples     | `docs/automation/structured-ai-prompts.md`                      |

## Related Resources

These existing guides are **actionable references** (not deep-dives) that agents should read during implementation:

| Resource                                                    | Type         | Purpose                                                                                  |
| ----------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------- |
| `docs/guides/design/design-reasoning.md`                    | Action guide | Design philosophy + token change procedure                                               |
| `docs/guides/operations/workflow.md`                        | Action guide | Human-friendly epic/story workflow checklist                                             |
| `docs/guides/references/review-checklist.md`                | Redirect     | Review and close now live in the four phase skills                                       |
| `.github/copilot-instructions.md`                           | Instructions | Agent operational playbook (TL;DR, rules, etc)                                           |
| `.github/skills/epic-plan/SKILL.md`                         | Skill        | Plan an epic: scope, pack, story docs (skills indexed in `.github/skills-registry.json`) |
| `.github/skills/epic-build/SKILL.md`                        | Skill        | Build a story: one commit, Tier 1, the commit gate                                       |
| `.github/skills/epic-close/SKILL.md`                        | Skill        | Close an epic: surface table, truth-check, Tier 2, archive batch                         |
| `.github/skills/ship-pr/SKILL.md`                           | Skill        | Ship one PR per epic: template sections, commit-level review, CI green                   |
| `.github/skills/quality-gates/SKILL.md`                     | Skill        | The one numbered gate table (Tier 1 and Tier 2)                                          |
| `.github/instructions/uiux-design-protocol.instructions.md` | Instructions | UIUX design protocol (Storybook-first + fundamentals + AI-slop)                          |
| `.github/skills/frontend-audit/SKILL.md`                    | Skill        | Frontend audit — pre-ship UI checklist (Parts 2–4)                                       |

## Tooling Reference

| Tool                          | Purpose                                     | Configuration                          |
| ----------------------------- | ------------------------------------------- | -------------------------------------- |
| Storybook MCP                 | Component discovery, documentation lookup   | MCP settings                           |
| Playwright MCP                | Browser automation, screenshot verification | MCP settings                           |
| Chrome DevTools MCP           | Page inspection, performance auditing       | MCP settings                           |
| Codegraph MCP                 | Code intelligence, symbol graph exploration | MCP settings                           |
| `@google/design.md` lint tool | Token compliance linting                    | `npx @google/design.md lint DESIGN.md` |
