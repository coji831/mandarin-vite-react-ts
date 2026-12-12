---
purpose: "How to run, view, mock and verify a Storybook story for a shared component"
status: active
last-verified: 2026-10-31
audience: agent
type: guide
---

# Storybook: run, view, verify

The rule is in `.github/instructions/storybook-production-alignment.instructions.md` (stories are
component contracts, nothing else). This file is the mechanics.

## Storybook Quick Commands

Use these commands when working with Storybook:

| Command                                                  | Purpose                                                                                    | Port |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---- |
| `npm run storybook --workspace=@mandarin/frontend`       | Start Storybook dev server                                                                 | 6006 |
| `npm run build-storybook --workspace=@mandarin/frontend` | Build static Storybook output                                                              | —    |
| `npm run test-storybook --workspace=@mandarin/frontend`  | Run story tests: vitest run --project storybook (via @storybook/addon-vitest), no coverage | —    |

> **2026-12-12: `storybook-checks.yml` is parked, so story tests no longer run in CI.** A green PR
> says nothing about the story project, the component-level axe checks, or `lint:css` any more — run
> the command above locally before pushing a component change. Page-level axe still runs in CI:
> `pages.a11y.test.tsx` is part of `test:full`.

**cwd note:** `storybook` / `test-storybook` / `build-storybook` live in the `@mandarin/frontend` workspace only. The table shows the canonical repo-root command forms with `--workspace=@mandarin/frontend` (as `storybook-checks.yml` does). Running bare `npm run storybook` at the root fails.

**Do not start Storybook with `npm --prefix apps/frontend run storybook`.** `--prefix` resolves the package but leaves the shell's working directory in place, and `@storybook/builder-vite` generates the iframe import map with `path.relative(process.cwd(), importPath)` — so the map keys come out absolute and **every** story dies with `TypeError: importers[path] is not a function`, even though the build "succeeds". `.storybook/main.ts` now fails fast with an actionable message when `process.cwd()` is not the workspace root (Vitest story runs are exempt — `@storybook/addon-vitest` uses its own resolution). Use `--workspace=@mandarin/frontend`, or run `npm run storybook` from `apps/frontend`.

**Accessibility is enforced on two surfaces with one rule set.** Components are covered by the Storybook axe gate above: `preview.tsx` sets `parameters.a11y.test: "error"`, so `test-storybook` fails on any axe violation in a story, running the six WCAG 2.2 A/AA tags named in that file's `a11y.options.runOnly`. Pages are covered by `apps/frontend/src/__tests__/pages.a11y.test.tsx` in the unit suite, which `test` and `test:full` already collect: it renders every route in `.github/page-inventory.json` through the real router in guest state and runs the same tags. The only pages it excludes are `/learn` and `/learn/basic`, which are `<Navigate>` redirects to `/learn/foundations` — that surface is checked directly.

### How to View Stories in the Browser

After running `npm run storybook --workspace=@mandarin/frontend`, Storybook opens at `http://localhost:6006`. Use the `open_browser_page` tool to open this URL, then navigate to the story via the sidebar.

Story URLs follow this pattern:

```
http://localhost:6006/?path=/story/pages-dashboard--loading
http://localhost:6006/?path=/story/pages-learn-foundations--pinyin
```

Format: `/?path=/story/<lowercased-title-with-hyphens>--<story-export-name-lowercased>`

### Available Decorators

All defined in `.storybook/decorators/`:

- `withAppLayout(path)` — wraps story in full AppLayout with sidebar
- `withLearnLayout` — wraps story in LearnLayout with pill tabs
- `withGuestAuth` — overrides auth context to unauthenticated mode

### How to Verify a Story

1. Run `npm run storybook --workspace=@mandarin/frontend` (keep running in background)
2. Open `http://localhost:6006` in the browser
3. Navigate to the story via the sidebar or direct URL
4. Verify all visual states render correctly (default, loading, error, empty)
5. For page stories, verify the full layout chain is applied via decorators
