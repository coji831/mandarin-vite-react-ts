# Frontend audit — Parts 3 and 4 (verification, integration)

Read this file before auditing Parts 3 and 4; the core `SKILL.md` names it.

## Part 3 — Verification

- **Registry + states** — every shared component declares `storybook.storyFile` + non-empty valid `states` (`check:registry-stories`); states cover the declared set (loading/empty/error/disabled where applicable) via stories + MSW.
- **Tests present + passing** — per `testing-standards.md` (Testing-Trophy, not coverage %); changed code has a test.
- **States matrix (page containers)** — Default/Loading/Empty/Error/Edge/Guest ALL present in `page-inventory.json` `states[]` + mapped to stories + MSW-mocked (static pages exempt where no initial fetch). High if a fetching container lacks a state.
- **Layout stories target the real layout** — page stories use `AppLayout`/`LearnLayout` as `component:`, not an inline stand-in.
- **MSW-only for data states** — data states mocked via MSW, not store-injection (store/context injection only in decorators for auth/guest/layout).
- **Story ↔ production parity** — open the Storybook story and the production page in browser, wait for both to fully render, compare the SAME state (loading↔loading, data↔data), verify data parity (same rows/cards/items), compare layout/spacing/colors.
- **Visual overflow** — `scrollWidth > clientWidth` / clipping / unexpected horizontal scrollbars on dynamic containers; flex-shrink clip (`flex-shrink:0` on growing children; ONE unified scroll container).
- **Async-enrich rendering** — derived/enriched display fields read from the display shape, not the raw fetch shape.
- **Story isolation** — stories that read/write localStorage/singletons reset in per-story `beforeEach`.
- **Responsive + CLS** — 320/768/1024 + mobile spot-check; skeleton dims = final dims; no layout shift when data resolves.
- **a11y** — interactive elements have `role`, `aria-label`, `tabIndex`, keyboard handlers; `React.memo` where frequently re-rendering.

## Part 4 — Integration

- **External DOM libs** — canvas/animation libs (hanzi-writer, D3) integrated per `react-external-libs.md`: ref stability, DOM ownership, lifecycle coordination; no direct DOM writes fighting React.
- **Feature conventions** — quiz/review follow `quiz-architecture.md` (strategy pattern, routing, component reuse); no feature logic in stories.
- **No business logic in stories** — stories are thin visual shells over real data flow; no home-grown data fetching/state machines inside a story.
- **Doc ↔ code truth-check** — for changed components/features, verify the feature's own
  `apps/frontend/src/features/<feature>/docs/design.md` plus its BR/impl still match (renamed components
  reflected, endpoints accurate).
