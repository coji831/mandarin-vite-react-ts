---
name: frontend-audit
description: "Run this skill when auditing frontend code — UI, components, pages, or full userflows. Part 1 covers the 12 UIUX fundamentals + the AI-slop checklist (first-class); Parts 2–4 cover architecture & data, verification, and integration so ALL frontend development is audited. Use after implementing a frontend feature, before closing a UI story, or when reviewing any frontend change."
user-invocable: true
---

# Frontend Audit Skill

The umbrella audit procedure for ALL frontend work, built on `docs/guides/design/uiux-fundamentals.md` (the 12 fundamentals + QA pyramid + AI-slop list) and `frontend-component-architecture.md` (structure/state/logic). **UIUX + AI-slop is Part 1; Parts 2–4 cover the rest.** Supersedes `uiux-audit` and the older `frontend-audit`/`component-decomposition`.

## When to Use

- After implementing a frontend feature (self-audit by Frontend Engineer)
- During code review (Code Reviewer checking frontend changes)
- Before closing a story that touches UI
- When auditing a full page/userflow against the fundamentals
- When debugging UI quality, "AI slop", or architecture drift

## 0. Preparation (read before auditing)

1. `docs/guides/design/uiux-fundamentals.md` — the 12 fundamentals + AI-slop checklist + QA pyramid (Part 1's spec)
2. `frontend-component-architecture.md` — 3-tier hierarchy, state colocation, logic placement, barrels, stores, drift (Part 2's ruleset)
3. `DESIGN.md` — tokens, component specs, Elevation Usage Ladder, Global Motion Rule
4. `.github/component-registry.json` — the ONLY allowed component list
5. `docs/guides/design/page-archetypes.md` — the archetype contract for page surfaces
6. Run the machine gates first (below) — they surface most violations before the human pass.

## 1. Machine Gates (run first — L1/L2/L3 of the QA pyramid)

- `npm run design-audit:foundation` → **0 findings** (gate 9: tokens, slop, magic values, color-role leaks, elevation/z-index, line-height/weight literals). `--full` is a pinned baseline, not this gate: compare to the base, never chase zero.
- `npx @google/design.md lint DESIGN.md` → 0
- `npm run lint` + `npm run typecheck` → 0
- `npm test` (changed scope) → pass
- `npm run test-storybook --workspace=@mandarin/frontend` → pass (includes the **hard axe gate**: `a11y.test:'error'`, WCAG 2.2 `runOnly`)
- `npm run check:registry-stories` + `npm run check:page-inventory` → pass (registry contract + archetype conformance)
- **Visual regression (L4/L5):** if the story changed, the Chromatic baseline diff must be accepted/recorded.

> **Elevation blind spot:** `elevation-no-hairline`/`slop-untokened-shadow` only scope `--shadow-elevated-*` tokens — a surface on the compat `--shadow-sm` (e.g. Box `dark`/`card` Browse tier) is invisible to the rules. Always **also compare each surface's rendered shadow + hairline against the DESIGN.md Elevation Usage Ladder** (which declares Browse cards = `--shadow-elevated-1` + `--surface-border-subtle`). A 0-error audit does NOT prove ladder parity.
## Audit parts — read the reference before judging that part

The judgement rules live in `references/`. Read the file for each part you audit before you judge it:

- Part 1 (UIUX fundamentals + AI-slop, first-class): `references/part1-uiux-and-ai-slop.md`
- Part 2 (architecture and data): `references/part2-architecture-and-data.md`
- Parts 3 and 4 (verification, integration): `references/part3-verification-and-integration.md`

## Output Format

- Group findings by file path / surface
- For each: file/surface, description, which Part + fundamental/AI-slop item it maps to, severity (HIGH/MEDIUM/LOW), suggested fix
- For page audits: a rubric score table per surface (the 12 fundamentals + states + AI-slop) and the full-userflow walk
- End with a summary: X findings (Y high, Z medium) + a fix list
- Record the audit in `verification-artifacts/` (e.g. `frontend-audit-<page>-full-userflow.md`) with pass/fail + date
