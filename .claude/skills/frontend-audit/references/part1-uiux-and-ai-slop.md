# Frontend audit — Part 1 (UIUX fundamentals + AI-slop)

Read this file before auditing Part 1; the core `SKILL.md` names it.

## Part 1 — UIUX Fundamentals + AI-Slop (first-class)

### 1A. The 12 fundamentals (read the guide, then judge)

The twelve fundamentals, their applied form for PinyinPal, and the per-page / per-component split are in
`docs/guides/design/uiux-fundamentals.md` section 1. **Read it, do not score from memory.** The guide is
the definition; this skill is the sequence.

For each fundamental, record what you checked and the evidence (a selector, a measured value, or a
screenshot region). A fundamental scored with no evidence is a fundamental not checked. Machine-checkable
substitutes are preferred where they exist: the `design-audit` rules in `spine://rules` cover token
compliance, slop tells, elevation and z-index, so do not re-derive those by eye.

### 1B. AI-Slop checklist (12 items — `uiux-fundamentals.md` §3)

1. Gradient only on sanctioned surfaces (whitelist) — `slop-gradient`
2. No glassmorphism / backdrop-filter — `slop-backdrop-filter`
3. No glow/glass blur — `slop-blur`
4. Shadows tokenized — `slop-untokened-shadow`
5. Emoji only where `Icon` doesn't cover the surface; banned once covered (ADR-010) — `slop-emoji`
6. Resting amber shadow forbidden (hover/XP only) — `resting-amber-shadow`
7. No decorative animation/transition/transform in feature CSS — `transition-token-only` + Global Motion Rule
8. ≤1 filled saturated element per viewport (all hues) — `saturated-fill-overflow` + rubric one-CLA
9. Display headings carry `tracking-tight` — `display-tracking`
10. No confetti/particles/floating orbs/glow gradients (AI-Native UI / playful) — human
11. Microcopy: action verbs, empty states give a next step, no placeholder slop — human
12. No hardcoded color/spacing/font-size/line-height/font-weight/radius/z-index — `hardcoded-*` + `z-index-raw` + `inline-style-magic-value`
