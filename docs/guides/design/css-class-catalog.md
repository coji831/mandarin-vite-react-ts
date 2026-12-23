---
purpose: "Every utility, pattern and animation class the three stylesheets declare, with its first declarations"
status: active
last-verified: 2026-12-23
audience: agent
type: guide
---

# Class catalog

Generated from the live sheets by `node scripts/generate-class-catalog.mjs`. **Do not hand-edit**;
add the class to its sheet and re-run. `npm run check:class-catalog` fails when this file is stale.

Classes found: **161** across 3 sheets.

The rule it serves is in `.claude/rules/frontend-css-styling.md`: a value comes
from a token, and a repeated shape comes from one of these classes rather than a new block.

## globals.css

Tokens plus single-property utilities: `apps/frontend/src/styles/globals.css`. 142 classes.

| Class | First declarations |
| --- | --- |
| `.absolute` | `position: absolute;` |
| `.bg-error` | `background: var(--color-error);` |
| `.bg-error-bg` | `background: color-mix(in srgb, var(--color-error) calc(var(--status-tint) * 100%), transparent);` |
| `.bg-primary-bg` | `background: var(--accent-tint);` |
| `.bg-primary-bg-light` | `background: var(--accent-tint);` |
| `.bg-success` | `background: var(--color-success);` |
| `.bg-success-bg` | `background: color-mix(in srgb, var(--color-success) calc(var(--status-tint) * 100%), transparent);` |
| `.bg-surface-dark` | `background: var(--card);` |
| `.bg-surface-dark-alt` | `background: var(--canvas);` |
| `.bg-surface-dark-alt-2` | `background: var(--card);` |
| `.bg-surface-light-20` | `background: var(--surface-light-8);` |
| `.bg-surface-light-3` | `background: var(--surface-light-3);` |
| `.bg-surface-light-5` | `background: var(--surface-light-5);` |
| `.bg-transparent` | `background: transparent;` |
| `.bg-warning-bg` | `background: color-mix(in srgb, var(--color-warn) calc(var(--status-tint) * 100%), transparent);` |
| `.block` | `display: block;` |
| `.border-1` | `border-width: 1px; border-style: solid;` |
| `.border-2` | `border-width: 2px; border-style: solid;` |
| `.border-primary` | `border-color: var(--accent-fill);` |
| `.border-primary-border` | `border-color: var(--edge-control);` |
| `.border-surface` | `border-color: var(--hairline);` |
| `.border-surface-light-10` | `border-color: var(--surface-light-8);` |
| `.border-surface-subtle` | `border-color: var(--hairline);` |
| `.border-transparent` | `border-color: transparent;` |
| `.border-warning-border` | `border-color: var(--color-warn);` |
| `.cursor-not-allowed` | `cursor: not-allowed;` |
| `.cursor-pointer` | `cursor: pointer;` |
| `.disabled` | `opacity: 0.3; cursor: not-allowed;` |
| `.fixed` | `position: fixed;` |
| `.flex` | `display: flex;` |
| `.flex-1` | `flex: 1;` |
| `.flex-align-center` | `display: flex; align-items: center;` |
| `.flex-between` | `display: flex; align-items: center; justify-content: space-between;` |
| `.flex-center` | `display: flex; align-items: center; justify-content: center;` |
| `.flex-col` | `display: flex; flex-direction: column;` |
| `.flex-col-center` | `display: flex; flex-direction: column; align-items: center; justify-content: center;` |
| `.flex-wrap` | `flex-wrap: wrap;` |
| `.focus` | `border-color: var(--accent-fill);` |
| `.font-2xl` | `font-size: var(--font-2xl);` |
| `.font-3xl` | `font-size: var(--font-3xl);` |
| `.font-4xl` | `font-size: var(--font-4xl);` |
| `.font-5xl` | `font-size: var(--font-5xl);` |
| `.font-italic` | `font-style: italic;` |
| `.font-lg` | `font-size: var(--font-lg);` |
| `.font-md` | `font-size: var(--font-md);` |
| `.font-sm` | `font-size: var(--font-sm);` |
| `.font-xl` | `font-size: var(--font-xl);` |
| `.font-xs` | `font-size: var(--font-xs);` |
| `.fw-400` | `font-weight: var(--fw-400);` |
| `.fw-500` | `font-weight: var(--fw-500);` |
| `.fw-600` | `font-weight: var(--fw-600);` |
| `.fw-700` | `font-weight: var(--fw-700);` |
| `.fw-800` | `font-weight: var(--fw-800);` |
| `.gap-lg` | `gap: var(--space-lg);` |
| `.gap-md` | `gap: var(--space-md);` |
| `.gap-sm` | `gap: var(--space-sm);` |
| `.gap-xl` | `gap: var(--space-xl);` |
| `.gap-xs` | `gap: var(--space-xs);` |
| `.grid` | `display: grid;` |
| `.grid-2-col` | `display: grid; grid-template-columns: repeat(2, 1fr); width: 100%;` |
| `.grid-3-col` | `display: grid; grid-template-columns: repeat(3, 1fr); width: 100%;` |
| `.grow-1` | `flex-grow: 1;` |
| `.h-8px` | `height: 8px;` |
| `.h-auto` | `height: auto;` |
| `.h-full` | `height: 100%;` |
| `.hover` | `border-color: var(--edge-control);` |
| `.inline-block` | `display: inline-block;` |
| `.inline-flex` | `display: inline-flex;` |
| `.inset-0` | `inset: 0;` |
| `.items-center` | `align-items: center;` |
| `.justify-between` | `justify-content: space-between;` |
| `.justify-center` | `justify-content: center;` |
| `.left-0` | `left: 0;` |
| `.lh-1` | `line-height: var(--lh-1);` |
| `.lh-1-3` | `line-height: var(--lh-1-3);` |
| `.lh-1-4` | `line-height: var(--lh-1-4);` |
| `.lh-normal` | `line-height: var(--lh-normal);` |
| `.lh-tight` | `line-height: var(--lh-tight);` |
| `.line-through` | `text-decoration: line-through;` |
| `.m-0` | `margin: 0;` |
| `.max-w-320` | `max-width: 320px;` |
| `.max-w-450` | `max-width: 450px;` |
| `.max-w-480` | `max-width: 480px;` |
| `.max-w-full` | `max-width: 100%;` |
| `.mb-md` | `margin-bottom: var(--space-md);` |
| `.min-h-0` | `min-height: 0;` |
| `.min-w-0` | `min-width: 0;` |
| `.mt-md` | `margin-top: var(--space-md);` |
| `.mt-xs` | `margin-top: var(--space-xs);` |
| `.mx-auto` | `margin: auto;` |
| `.op-100` | `opacity: 1;` |
| `.op-40` | `opacity: 0.4;` |
| `.op-60` | `opacity: 0.6;` |
| `.op-80` | `opacity: 0.8;` |
| `.outline-none` | `outline: none;` |
| `.overflow-hidden` | `overflow: hidden;` |
| `.overflow-y-auto` | `overflow-y: auto;` |
| `.p-0` | `padding: 0;` |
| `.p-2xl` | `padding: var(--space-2xl);` |
| `.p-lg` | `padding: var(--space-lg);` |
| `.p-md` | `padding: var(--space-md);` |
| `.p-sm` | `padding: var(--space-sm);` |
| `.p-xl` | `padding: var(--space-xl);` |
| `.p-xs` | `padding: var(--space-xs);` |
| `.px-xs` | `padding-left: var(--space-xs); padding-right: var(--space-xs);` |
| `.py-md` | `padding-top: var(--space-md); padding-bottom: var(--space-md);` |
| `.py-sm` | `padding-top: var(--space-sm); padding-bottom: var(--space-sm);` |
| `.py-xs` | `padding-top: var(--space-xs); padding-bottom: var(--space-xs);` |
| `.radius-full` | `border-radius: 50%;` |
| `.radius-lg` | `border-radius: var(--radius-lg);` |
| `.radius-md` | `border-radius: var(--radius-md);` |
| `.radius-pill` | `border-radius: var(--radius-pill);` |
| `.radius-sm` | `border-radius: var(--radius-sm);` |
| `.relative` | `position: relative;` |
| `.self-start` | `align-self: flex-start;` |
| `.shrink-0` | `flex-shrink: 0;` |
| `.sr-only` | `position: absolute; width: 1px; height: 1px; padding: 0;` |
| `.text-accent` | `color: var(--accent-ink);` |
| `.text-capitalize` | `text-transform: capitalize;` |
| `.text-center` | `text-align: center;` |
| `.text-error` | `color: var(--color-error);` |
| `.text-left` | `text-align: left;` |
| `.text-muted` | `color: var(--ink-quiet);` |
| `.text-primary` | `color: var(--ink-1);` |
| `.text-primary-light` | `color: var(--accent-ink);` |
| `.text-secondary` | `color: var(--ink-2);` |
| `.text-success` | `color: var(--color-success);` |
| `.text-tertiary` | `color: var(--ink-3);` |
| `.text-underline` | `text-decoration: underline;` |
| `.text-uppercase` | `text-transform: uppercase;` |
| `.text-warning` | `color: var(--color-warn);` |
| `.text-white` | `color: white;` |
| `.tone-1` | `color: var(--md-tone-1);` |
| `.tone-2` | `color: var(--md-tone-2);` |
| `.tone-3` | `color: var(--md-tone-3);` |
| `.tone-4` | `color: var(--md-tone-4);` |
| `.tone-5` | `color: var(--md-tone-5);` |
| `.top-0` | `top: 0;` |
| `.tracking-tight` | `letter-spacing: var(--tracking-tight);` |
| `.tracking-wide` | `letter-spacing: 0.05em;` |
| `.w-full` | `width: 100%;` |
| `.whitespace-nowrap` | `white-space: nowrap;` |

## components.css

Multi-property component patterns: `apps/frontend/src/styles/components.css`. 12 classes.

| Class | First declarations |
| --- | --- |
| `.alert-error` | `background: color-mix(in srgb, var(--color-error) calc(var(--status-tint) * 100%), transparent); border: 1px solid var(--edge-danger); borde` |
| `.alert-info` | `background: var(--status-info-bg); border: 1px solid var(--status-info-border); border-radius: var(--radius-md);` |
| `.alert-success` | `background: color-mix(in srgb, var(--color-success) calc(var(--status-tint) * 100%), transparent); border: 1px solid var(--color-success); b` |
| `.alert-warning` | `background: color-mix(in srgb, var(--color-warn) calc(var(--status-tint) * 100%), transparent); border: 1px solid var(--color-warn); border-` |
| `.btn-base` | `border-radius: var(--radius-md); border: 1px solid transparent; font-size: 1em; font-weight: var(--fw-500);` |
| `.btn-close` | `position: absolute; background: transparent; border: none; color: var(--ink-3);` |
| `.card-interactive` | `background: var(--card); border: 1px solid var(--hairline); border-radius: var(--radius-md); cursor: pointer;` |
| `.card-raised` | `background: var(--card); border: 1px solid var(--hairline); border-radius: var(--radius-md);` |
| `.custom-scrollbar` | `width: 6px;` |
| `.hover-lift` | `transition: transform var(--transition-fast), box-shadow var(--transition-fast);` |
| `.hover-lift-sm` | `transition: transform var(--transition-fast), box-shadow var(--transition-fast);` |
| `.input-base` | `background: var(--surface-light-5); border: 1px solid var(--hairline); color: var(--ink-1); font-size: var(--font-lg);` |

## animations.css

Keyframes and animation classes: `apps/frontend/src/styles/animations.css`. 7 classes.

| Class | First declarations |
| --- | --- |
| `.animate-fade-in` | `animation: fade-in var(--duration-normal) ease-out;` |
| `.skeleton-loading` | `background: linear-gradient( 90deg, var(--surface-light-5) 0%, var(--surface-light-8) 50%,` |
| `.transition-all` | `transition: all var(--transition-fast);` |
| `.transition-border-color` | `transition: border-color var(--transition-fast);` |
| `.transition-colors` | `transition: background var(--transition-fast), border-color var(--transition-fast), color var(--transition-fast);` |
| `.transition-transform` | `transition: transform var(--transition-fast);` |
| `.transition-width` | `transition: width var(--transition-normal);` |
