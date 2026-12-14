---
name: quality-gates-tier-1
description: "Tier 1 quality gates: the commands every code change runs before a commit, each gate's scope and what it counts. Read before committing, or when a change needs its gates named."
user-invocable: true
---

# Tier 1 — every code change

The canonical gate table is these two skills together — Tier 1 here, Tier 2 in `quality-gates-tier-2`. **A
gate appears in exactly one place**, and nowhere else: any other doc points here or shows the command
verbatim. No doc defines its own gate set. Row numbers are permanent; a new gate takes the next free one.

## The table

| # | Gate | Command | Scope | Measures |
| --- | --- | --- | --- | --- |
| 1 | Format | `npm run format` / `npm run format:check` | both | matched files from the format globs; none printed |
| 2 | Lint | `npm run lint` (0 errors) | both | linted files across both workspaces; none printed |
| 3 | CSS lint | `npm run lint:css --workspace=@mandarin/frontend` | frontend | linted stylesheets from the `src/**/*.css` glob; none printed |
| 4 | Type-check + build | `npm run build` | both | workspace builds from the package.json workspaces list; none printed |
| 5 | Tests, changed scope | `npm test` | both | changed-scope tests from the non-storybook frontend and backend vitest projects |
| 21 | Commit message | `npm run check:commit-message` | both | non-merge commits in <merge-base(main, HEAD)>..HEAD: type, scope, description and the 72-character subject limit |

Notes that cost a run when missed:

- **`npm run build` IS the frontend type-check**; `tsc -b` covers the whole `src` graph.
- **`npm test` is `vitest run --changed`**: changed-scope only, and can pass with zero tests; `test:full` is the real suite.
- **Gate 21 reads git history, not the working tree**; an empty range passes.
- **Two fast paths, neither a substitute.** `format:check:changed` runs gate 1 over changed and
  untracked files (~1 s vs 22 s). `gates:changed` picks gates from changed paths and **fails open**
  on a manifest, unknown path or unreadable git state. A close still runs the full sweep.

The remaining rows, and the notes they earn, are in `quality-gates-tier-2`.
