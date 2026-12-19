# Frontend audit — Part 2 (architecture and data)

Read this file before auditing Part 2; the core `SKILL.md` names it.

## Part 2 — Architecture & Data

**Ruleset:** `frontend-component-architecture.md`.

- **Three layers** — thin page container (≤ ~100 JSX lines, delegates) → feature components → shared primitives. No feature logic in `shared/`, no raw-HTML soup in a page.
- **Shared component reuse** — no reimplementation of any shared component (Button, Input, LoadingScreen, ErrorScreen, Progress, FilterChip, Switch, ContentBrowser, PageHeader, Box, Empty). A raw native element carrying shared-component classes (`btn-*`, `input-*`, `card-*`) is a violation. Extend via new props; never CSS-cascade overrides.
- **State colocation** — lift only when ≥2 siblings share it; compute derived values in render; server/data state behind a service + hook; URL-as-state for shareable/filterable; global store ONLY for cross-cutting.
- **Logic placement** — JSX is a pure projection; side effects in event handlers; `useEffect` last resort; reusable stateful behavior → hook; stateless domain/API → service; complex flows → store with named actions.
- **Service layer / API** — no `apiClient` calls from hooks/components; every HTTP call goes through a feature service (`passageService`, `wordService`). High if a component calls `apiClient` directly.
- **Barrels** — `index.ts` re-exports only, never inline types/constants/logic; local shared components use the barrel, spine direct from `@coji831/spine-react` (no re-export).
- **Store placement** — stores in `stores/` (feature or `shared/store/`), never in `components/`.
- **Input / timer edge cases** — countdown timers have an explicit "time's up" transition; auto-submit inputs account for multi-syllable input (longer debounce or explicit submit). Per `frontend-input-handling.md`.
- **Extraction triggers** — JSX branch >50–80 lines; new local state in a render branch; props changing together; same JSX in 2+ places; file under `components/` past ~250 lines (`large-component` advisory).
- **Named `XxxProps`** for >2 props; data down / `onXxx` up; composition over prop-drilling.
- **Design-system drift** — an API, path or token change must update `DESIGN.md` + `.github/component-registry.json` in the same commit; the API lives in the TS type or spine.
- **CSS import bypass** — no `eslint-disable-next-line no-restricted-imports` to bypass CSS import restrictions.
- **Global CSS bleed** — no component styles leaking via global `button`/`input`/`select` resets.
