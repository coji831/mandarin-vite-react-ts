---
purpose: "The consumption contract for the installed design system: which components are spine's, how spine's CSS layer resolves against ours, whose each token namespace is, and where to look before writing UI."
status: active
last-verified: 2026-12-13
type: guide
audience: agents
---

<!--
spine-canary: spine-react 0.10.0 · spine-tokens 0.4.0 · 17 spine re-exports · 23 local exports · 46 registry entries

Why: `npm run check:doc-links` re-derives those five values from `apps/frontend/package.json`,
`apps/frontend/src/shared/components/index.tsx` and `.github/component-registry.json`. Edit the code, then
edit this line: the check fails when the two disagree.
-->

# Consuming spine

Where a component comes from, and the three ways a consumer gets it wrong. It says nothing about what a
component looks like; the stories and the design guides do that.

Two packages are installed from GitHub Packages and imported once, in `apps/frontend/src/main.tsx`:
`@coji831/spine-react` (components, plus one stylesheet) and `@coji831/spine-tokens` (the token layer).
Every other generic component in this app is a re-export.

## 1. Who owns a component

A generic component is **re-exported** by `apps/frontend/src/shared/components/index.tsx`. The barrel is
the import site; the implementation is in the package, so there is no path in this repo to cite for it.

| Import from the barrel                                                                                            | Spine's export |
| ----------------------------------------------------------------------------------------------------------------- | -------------- |
| `Box` `Chip` `Badge` `Card` `Grid` `Input` `Modal` `RadioGroup` `Skeleton` `Spinner` `Tabs` `TextLink` `Textarea` | the same name  |
| `EmptyState`                                                                                                      | `Empty`        |
| `ProgressBar`                                                                                                     | `Progress`     |
| `SearchInput`                                                                                                     | `SearchField`  |
| `ToggleSwitch`                                                                                                    | `Switch`       |

**The four alias rows are deliberate; do not rename them.** 166 files import through the barrel, so the
barrel was the whole lever the migration needed, and a rename buys nothing.

A folder under `shared/components/` that holds only `X.stories.tsx` means `X` is spine's: the folder keeps
the story surface, not an implementation. A spine export you add to the barrel gets the same two things the
other 17 have — a registry row and a story beside it in that folder — or the next agent finds neither.

The barrel has 56 export statements: **17** spine re-exports, **23** local, **16** type-only. The 23 local
ones are this repo's own components and hooks. Two names collide with spine's and the barrel's local one
wins, because that is what the app imports: `Icon` (this repo's Lucide wrapper) and `Button` (its gradient
and lift are product choices).

Spine (0.10.0) exports 45 value names, more than the barrel re-exports. If a generic component is
missing, add one re-export line to the barrel; do not build a local copy of it.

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
2. `apps/frontend/src/shared/components/index.tsx`: is it already re-exported, and under which name?
3. The component's story: the states that count as covered, and autodocs generated from the types.
4. `.github/component-registry.json`: is it registered, and does `check:registry-stories` resolve its
   `importPath` and `storybook`? The registry carries **no `props`** — its `scope` forbids re-adding them.
5. `tools/spine-token-names.json` for a token name, `docs/guides/design/css-class-catalog.md` for a class.

## 5. Never do these

- **Never re-implement an export**, spine's or the barrel's local ones. Import it, or add the missing
  re-export line to the barrel.
- **Never declare a `--sp-*` name here.**
- **Never add a `props` block to the component registry.** The API lives in spine's resource or in the
  component's own TS type; a second copy is a copy that goes stale, and this one did.
- **Never rename an alias** (`ProgressBar`, `ToggleSwitch`, `SearchInput`, `EmptyState`).
- **Never beat the layer with `!important`.** An unlayered consumer rule is enough, and a rule that does
  not take effect is a specificity question answered by reading the computed style.
