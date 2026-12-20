---
purpose: "The consumption contract for the installed design system: which components are spine's, how spine's CSS layer resolves against ours, whose each token namespace is, and where to look before writing UI."
status: active
last-verified: 2026-12-20
type: guide
audience: agents
---

<!--
spine-canary: spine-react 0.10.0 · spine-tokens 0.4.0 · 152 files import @coji831/spine-react directly · 25 local exports · 52 registry entries

Why: `npm run check:doc-links` re-derives those five values from `apps/frontend/package.json`, the source
tree under `apps/frontend/src`, `apps/frontend/src/shared/components/index.tsx` and
`.github/component-registry.json`. Edit the code, then edit this line: the check fails when the two
disagree.
-->

# Consuming spine

Where a component comes from, and the three ways a consumer gets it wrong. It says nothing about what a
component looks like; the stories and the design guides do that.

Two packages are installed from GitHub Packages. Their two stylesheets are imported once, in
`apps/frontend/src/main.tsx`: `@coji831/spine-react/style.css` and `@coji831/spine-tokens/spine.css`
(the token layer). Spine components are imported directly from `@coji831/spine-react` at each call
site; the local `shared/components` barrel exports only this repo's own components.

## 1. Who owns a component

A spine component is imported **directly from the package** at the call site:
`import { Box, Card } from "@coji831/spine-react"`. There is no re-export through
`apps/frontend/src/shared/components/index.tsx` and no alias table: use spine's own names
(`Empty`, `Progress`, `SearchField`, `Switch`), never the retired local aliases.

| Spine export                                                                                                                                                        | Import from            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `Alert` `Box` `Chip` `Badge` `Card` `Empty` `Grid` `Input` `Modal` `Progress` `RadioGroup` `SearchField` `Skeleton` `Spinner` `Tabs` `TextLink` `Textarea` `Switch` | `@coji831/spine-react` |

`apps/frontend/src/shared/components/index.tsx` exports only this repo's own components and hooks. The
barrel has 43 export statements: **25** local value exports and **18** type-only; **0** spine
re-exports. Two names collide with spine's and the local copy wins for consumers of the barrel: `Icon`
(this repo's Lucide wrapper) and `Button` (its gradient and lift are product choices). A local wrapper
may compose spine directly.

A folder under `shared/components/` that holds only `X.stories.tsx` means `X` is spine's: the folder keeps
the story surface, not an implementation. A spine component you add to the registry gets a registry row
with `importPath: "@coji831/spine-react"` and a story beside it in that folder — or the next agent finds
neither.

Spine (0.10.0) exports 45 value names. If a generic component is missing, import it from the package
(plus its registry row and story); do not build a local copy and do not add a re-export line to the
barrel — ESLint `no-restricted-imports` rejects one.

## 2. Two layers, and the trap inside ours

```
@coji831/spine-tokens/spine.css  → declares --sp-*
@coji831/spine-react/style.css   → every component rule sits inside `@layer spine`
src/index.css → styles/globals.css → fonts, components, animations; no @layer
```

Unlayered CSS beats layered CSS whatever the order and whatever the specificity, so this repo's
stylesheet wins over a spine component rule without `!important`. `styles/spine-overrides.css` is the file
for a deliberate exception; it holds one, and it says why.

**The trap is our own sheets.** Between two unlayered rules of equal specificity the one that lands later
wins, and it is not obvious which lands later, because `main.tsx` imports `App` before `index.css`. Four
of the seven defects found after the migration were this shape, and each took a different fix:

| Symptom                                                  | Fix                                                         |
| -------------------------------------------------------- | ----------------------------------------------------------- |
| `flex-1` (basis `0`) collapsed the mobile answer field   | remove the utility from the markup                          |
| `.btn-base`'s `font-family: inherit` beat the hanzi face | a compound selector, `.grammar-hub__segment-token.btn-base` |
| `p-md` blocked the rail's own padding                    | put the declaration in `SideNav.css`                        |
| a page header CTA could not shrink                       | `min-width: 0` on the block that could not                  |

The rule: read the computed style, then put the decision in the component's own stylesheet or markup.
`!important` is how the layer guarantee above gets broken.

## 3. Tokens: two vocabularies, one owner

- **`--sp-*` is spine's.** The package declares it. Never declare one here: in `:root` it is a
  `generic-violation` in `check:spine-parity`, and anywhere else it silently shadows the package's value.
- **Unprefixed parity names are this repo's** (`--space-md`, `--radius-md`, ...): the same role spine
  owns, re-declared at this theme's value and gated by `check:spine-parity` against the committed
  snapshot. A component stylesheet here reads `var(--space-md)`; a spine component reads
  `var(--sp-space-md)`. The two never meet in one rule.
- **Product-domain names** are the roles spine has no equivalent for: `--md-tone-1..5`,
  `--md-tone-contour-*`, `--font-hanzi`, `--size-well`, `--size-focal-glyph`, `--size-hub-sheet`, and the
  paper family. They are the snapshot's `domain` list, which is hand-maintained and is the boundary.
- **Retired names** (`--tone-*`, `--shadow-md`, `--surface-border-subtle`) are in the snapshot's
  `retired` list. A rule or a doc that still reads one is stale.
- **`--hairline` is ours, `--sp-hairline` is spine's**, for the same role. Spine also ships a themed
  `--sp-font-hanzi` (LXGW/KaiTi), which `spine-overrides.css` uses for chip glyphs; `--font-hanzi` is
  this repo's Noto stack.

`tools/spine-token-names.json` is the name list all of that is measured against. Its provenance block names
the spine commit it was taken from; regenerate it, never hand-edit `canonical` or `deprecated`.

## 4. Where to look, in order

1. `spine://components/{name}` through the spine MCP: the contract, current props, variants and states.
2. `apps/frontend/src/shared/components/index.tsx`: is it a local component or wrapper this repo owns?
   Anything generic comes from `@coji831/spine-react` directly (no barrel re-export, no alias).
3. The component's story: the states that count as covered, and autodocs generated from the types.
4. `.github/component-registry.json`: is it registered, and does `check:registry-stories` resolve its
   `importPath` and `storybook`? The registry carries **no `props`** — its `scope` forbids re-adding them.
5. `tools/spine-token-names.json` for a token name, `docs/guides/design/css-class-catalog.md` for a class.

## 5. Never do these

- **Never re-implement an export**, spine's or a local shared component's. Import spine directly from
  `@coji831/spine-react`; import this repo's own components through `shared/components`.
- **Never re-export `@coji831/spine-react` through the barrel**, and never create an alias for a spine
  export. Import spine's own name at the call site; the ESLint guard on
  `apps/frontend/src/shared/components/index.tsx` rejects a spine import there.
- **Never declare a `--sp-*` name here.**
- **Never add a `props` block to the component registry.** The API lives in spine's resource or in the
  component's own TS type; a second copy is a copy that goes stale, and this one did.
- **Never beat the layer with `!important`.** An unlayered consumer rule is enough, and a rule that does
  not take effect is a specificity question answered by reading the computed style.
