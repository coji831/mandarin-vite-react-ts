---
name: "PinyinPal Design System — Night Bench"
description: "Design tokens and component specifications for the PinyinPal Mandarin learning platform. Warm gold accent (rgba(216,164,92)) on a near-black warm canvas (#17130f)."
tokens:
  colors:
    primary:
      base: ["#B45309", "#92400E", "#D97706"]
      hover: "#D97706"
      bg: ["rgba(180,83,9,0.18)", "rgba(180,83,9,0.08)", "rgba(180,83,9,0.12)"]
      border: ["rgba(180,83,9,0.3)", "rgba(180,83,9,0.4)", "rgba(180,83,9,0.6)"]
    success:
      base: ["#34D399"]
      bg: ["rgba(52,211,153,0.15)"]
      border: ["rgba(52,211,153,0.3)"]
    error:
      base: ["#EF6B6B"]
      bg: ["rgba(239,107,107,0.15)"]
      border: ["rgba(239,107,107,0.3)"]
    warning:
      base: ["#F59E0B"]
      bg: ["rgba(245,158,11,0.15)"]
      border: ["rgba(245,158,11,0.3)"]
    info:
      default: "#FCD34D"
      blue: "#D4A843"
      purple: "#F59E0B"
    info-variants:
      default:
        bg: "rgba(252,211,77,0.15)"
        border: "rgba(252,211,77,0.3)"
      blue:
        bg: "rgba(212,168,67,0.15)"
        border: "rgba(212,168,67,0.3)"
      purple:
        bg: "rgba(245,158,11,0.15)"
        border: "rgba(245,158,11,0.3)"
    neutral:
      base: ["#78716C"]
      bg: ["rgba(120,113,108,0.15)"]
      border: ["rgba(120,113,108,0.3)"]
    surface:
      dark: ["#262321", "#1C1917", "#2D2A27"]
      border: "#3D3935"
      border-subtle: "rgba(255,255,255,0.08)" # hairline for elevated surfaces (cards, modal, popovers); --hairline stays for structural dividers
      light:
        [
          "rgba(255,255,255,0.03)",
          "rgba(255,255,255,0.05)",
          "rgba(255,255,255,0.08)",
          "rgba(255,255,255,0.1)",
          "rgba(255,255,255,0.2)",
        ]
      overlay: "rgba(38,35,33,0.3)"
      hover: "rgba(61,57,53,0.5)"
    text:
      # Text role tiers (ADR-008 / Q4), in spine's ink vocabulary (step 1a renamed
      # them; step 1b solved the values). Ratios are against the CARD — the binding
      # plane on a dark surface.
      #   ink-1/2/3 = body text (>=4.5:1) · ink-quiet = information-bearing meta (>=4.5:1)
      #   ink-wash-subtle/ghost = decorative-only + large (never placeholder text — SC 1.4.3 requires >=4.5:1)
      ink-1: "#dad3c5" # 11.70:1 on --card (12.41:1 on --canvas) — body ink
      ink-2: "#a89a81" # 6.31:1 on --card — second tier
      ink-3: "#8d806a" # 4.50:1 on --card — third tier, solved on the card
      ink-quiet: "#948770" # 5.24:1 on --canvas, 4.94:1 on --card — the quiet meta tier
      ink-wash-subtle: "rgba(255,255,255,0.2)" # decorative-only + large
      ink-wash-ghost: "rgba(255,255,255,0.05)" # decorative-only + large
    # ADR-011 (landed via ADR-012): the PAPER SURFACE — a separate surface the
    # long-form reading page selects, never a light mode (ADR-001 stands; there is
    # no theme switch and no re-pointing of --canvas/--ink-*). Values are the
    # locked paper ladder measured on the 2026-09-12 options demo.
    paper:
      surface: "#ece2cd" # --surface-paper: the reading plane (aged warm paper)
      surface-alt: "#f4efe3" # --surface-paper-alt: the raised sheet on paper (1.12:1 over surface)
      surface-border: "#dccfae" # --surface-paper-border: grouping on paper, NOT meaning (1.16:1)
      surface-track: "color-mix(in srgb, var(--text-paper-primary) 44%, var(--surface-paper-alt))" # --surface-paper-track: the empty track, drawn ON the paper sheet (>=3:1)
      text-primary: "#2a231b" # --text-paper-primary: body ink — 12.05:1 on surface, 13.51:1 on surface-alt
      text-secondary: "#574e42" # --text-paper-secondary: second tier — 6.34:1 / 7.11:1
      text-tertiary: "#6b6454" # --text-paper-tertiary: third tier — 4.57:1 / 5.12:1 (solved on surface-alt)
    overlay: ["rgba(0,0,0,0.7)"]
    xp:
      base: ["#FBBF24"]
      bg: ["rgba(251, 191, 36, 0.15)"]
      border: ["rgba(251, 191, 36, 0.3)"]
    blue:
      base: ["#3B82F6"]
      bg: ["rgba(59,130,246,0.15)"]
      border: ["rgba(59,130,246,0.3)"]
    green:
      base: ["#34D399"]
      bg: ["rgba(52,211,153,0.15)"]
      border: ["rgba(52,211,153,0.3)"]
    purple:
      base: ["#A78BFA"]
      bg: ["rgba(167,139,250,0.15)"]
      border: ["rgba(167,139,250,0.3)"]
    stroke-demo:
      ["#ff6b6b", "#4ecdc4", "#45b7d1", "#96ceb4", "#ffeaa7", "#dda0dd", "#f0a500", "#e8a87c"]
    tone-contour:
      bg: "#3a3a5e"
      axis: "#1a1a2e"
    # Pinyin tone colors (standard convention) — values from globals.css `--md-tone-1..5`.
    # Shared variants, both consumer-owned: Box `.box-tone-1..5` (outline pill, styles/tone-surfaces.css)
    # and Button `.btn-tone-1..5` (2px outline selectable, styles/button-product.css). The tone ramp is
    # Mandarin's, not spine's — spine's token build rejects any property outside `--sp-*`.
    tone-1:
      value: "rgba(255, 68, 68, 1)"
      box-variant: "box-tone-1"
      button-variant: "btn-tone-1"
    tone-2:
      value: "rgba(255, 140, 0, 1)"
      box-variant: "box-tone-2"
      button-variant: "btn-tone-2"
    tone-3:
      value: "rgba(76, 175, 80, 1)"
      box-variant: "box-tone-3"
      button-variant: "btn-tone-3"
    tone-4:
      value: "rgba(33, 150, 243, 1)"
      box-variant: "box-tone-4"
      button-variant: "btn-tone-4"
    tone-5:
      value: "rgba(158, 158, 158, 1)"
      box-variant: "box-tone-5"
      button-variant: "btn-tone-5"
  spacing: ["8px", "12px", "16px", "24px", "32px", "40px"]
  layout: # Page-anatomy layout tokens (blueprint A2 — the page-anatomy law, ratified rollout S0)
    # Per-archetype content measure. Values grounded in current shipped pages / canonized exemplars;
    # drift leaders migrate to these in the S1/S2 rollout waves. NEVER hardcode a page max-width —
    # consume --page-measure-<archetype> via the PageShell primitive instead.
    page-measure: # --page-measure-<archetype>: content max-width per archetype (spine's generic
      # archetype vocabulary, closed set of 13; PageShell maps PinyinPal's pages onto these names)
      overview: "960px" # overview (DashboardPage canonized exemplar)
      list: "1200px" # list (ContentBrowser / PhoneticClustersPage, dense browse)
      detail: "620px" # detail (ReviewView golden template); Quiz flow ~620-700
      create-edit: "720px" # create-edit: a form that writes one record
      settings: "1000px" # settings (ProgressPage real content shell)
      auth: "420px" # auth (AuthForm centered single-column)
      search: "1000px" # search: a query and its results
      profile: "960px" # profile: one identity plus its activity
      notifications: "760px" # notifications: a chronological stream
      reports: "1200px" # reports: tables and charts
      empty: "620px" # empty: one message and one way out
      not-found: "620px" # not-found: one message and one way back
      wizard: "720px" # wizard: a sequence of steps
    page-pad: "24px" # --page-pad: responsive horizontal page gutter (= space-lg)
    section-rhythm: # --section-rhythm-*: vertical rhythm BETWEEN page sections (outer > item gap)
      sm: "24px" # space-lg
      md: "32px" # space-xl
      lg: "40px" # space-2xl
    chrome-h: "56px" # --chrome-h: AppTopBar height (shared chrome height — single source)
    card-gutter: # --card-gutter-*: PageGrid gutter per density tier
      sm: "16px" # space-md
      md: "20px"
      lg: "24px" # space-lg
    measure-prose: "720px" # --measure-prose: long-form reading measure (≈65ch at 16px; px per unit-allowed-list)
  size:
    touch: "28px" # --size-touch: minimum touch-target dimension (WCAG 2.5.8)
    well: "40px" # --size-well: tile-well square (spine's `size.well` primitive — the glyph tile)
    focal-glyph: "48px" # --size-focal-glyph: the focal hanzi (the character in play); PinyinPal domain name — spine has no equivalent
    hub-sheet: "420px" # --size-hub-sheet: the lexical hub peek sheet's inline size (rework-proposal §0.4); PinyinPal domain name — spine owns no sheet
  radii: ["0px", "0px", "0px", "0px"]
  shadows:
    xp-glow: "0 0 8px rgba(251, 191, 36, 0.3)"
  transitions:
    fast: "120ms ease-out"
    normal: "240ms ease-out"
    slow: "360ms ease-out"
  z-index: # --z-* ladder — stacking order (ascending): content < chrome < popover < modal < toast
    content: 1 # base content layer
    chrome: 10 # app chrome (top bar / side nav)
    popover: 100 # popovers / dropdowns / menus
    modal: 200 # modal overlays
    toast: 300 # toasts (highest)
  typography:
    sizes: ["12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px", "40px", "48px"]
    display-tiers-fluid: # --font-3xl..6xl → Utopia-style clamp() (Q5 ADR) — names stable, values fluid
      font-3xl: "clamp(1.75rem, 1.25rem + 1vw, 2rem)" # 28px → 32px
      font-4xl: "clamp(2rem, 1.5rem + 1.25vw, 2.5rem)" # 32px → 40px
      font-5xl: "clamp(2.5rem, 1.75rem + 1.75vw, 3rem)" # 40px → 48px
      font-6xl: "clamp(3rem, 2.25rem + 2vw, 3.75rem)" # 48px → 60px
    line-heights: # --lh-* ladder (Q5) — wired into .lh-* utilities
      lh-1: "1" # legacy leading-none tier
      lh-tight: "1.15"
      lh-normal: "1.5" # body default
      lh-relaxed: "1.6" # long-form prose
      lh-display: "1.08" # display headings
      lh-1-3: "1.3" # legacy tier (HubIdentityCard meaning)
      lh-1-4: "1.4" # legacy tier (ReviewCard full answer)
    font-weights: # --fw-* ladder — wired into .fw-* utilities
      fw-400: "400" # body / default
      fw-500: "500" # medium emphasis
      fw-600: "600" # semibold — buttons, badges, labels
      fw-700: "700" # bold — display emphasis
      fw-800: "800" # extrabold — hero display
    tracking-tight: "-0.02em" # display headings (Latin only — never on hanzi glyphs)
    font-families: # CJK-first identity (A3) — Latin face + hanzi face
      font-latin: "Manrope, ui-sans-serif, system-ui, sans-serif" # replaces Inter (AI-default tell)
      font-hanzi: "Noto Sans SC, PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif"
  gradients:
    primary: "linear-gradient(135deg, #B45309 0%, #92400E 100%)"
    success: "linear-gradient(90deg, #34D399 0%, #059669 100%)"
---

**Last Updated:** 2026-10-29

## Changelog

- **2026-10-29** — `tokens.size.hub-sheet` (`--size-hub-sheet: 420px`) added under ADR-005 for the lexical hub peek sheet (ADR-014). The hub is a navigator, not a session, so it is a cross-page right-edge sheet in the popover layer (`--z-modal`, no scrim above 767px) rather than a routed `detail` page: `--size-hub-sheet` is the sheet's inline size, and it is a PinyinPal domain name because spine owns no sheet. Gate #14's covered `size` family and gate #15's product-domain set both gained the name in the same change.

- **2026-10-27** — Shared-component catalog rows for A25 (Story 25-3): the `SideNav` row now records the Learn group as phase-as-sequencing-metadata (every item navigates — no lock state) and the `TopNav` row is restated as orphaned with its lock props dead (BM-1 L6: signals, not walls). Catalog text only — no token or component change.

- **2026-10-26** — Paper surface token family landed (ADR-011 consequence 3 via ADR-012): `tokens.colors.paper` (`--surface-paper`, `--surface-paper-alt`, `--surface-paper-border`, `--surface-paper-track`, `--text-paper-primary/-secondary/-tertiary`) and `tokens.size.well` (`40px`) / `tokens.size.focal-glyph` (`48px`) added to the frontmatter + globals.css in the same change. `PageShell` gained the `surface="paper"` register (the long-form reading page); no page consumes it yet. The `size` family of gate #14 now covers all three `--size-*` vars. Body § Color Roles + § Text-role tiers were aligned to the live ink/accent vocabulary in the same pass (names only — the rest of `tokens.colors` is still the deferred palette rewrite).

- **2026-10-24** — Step 1b of the spine-hybrid migration: Night Bench paint landed (ADR-011 and `context/topics/spine-mandarin/design-lead-1b-scope-ruling.md`). The three parity-covered families moved in this frontmatter only — `tokens.radii` → `0px`, the six elevation shadows → `none` (`xp-glow` survives), `tokens.transitions` → `120ms/240ms/360ms ease-out`. `tokens.colors` is untouched here; the palette rewrite is the deferred `design-md` step. Body sections still described the Amber Stone elevation/amber-glow policy as live until **2026-12-13**, when they were restated on `none` plus the hairline and the retired shadow names were dropped.

- **2026-09-10** — CJK-first identity (S1′a-1, blueprint P0-1): added `tokens.typography.font-families` (`--font-latin` = Manrope, `--font-hanzi` = Noto Sans SC stack) to DESIGN.md + globals.css; base `font-family` switched from `Inter` → `var(--font-latin)` — kills the "Inter = AI default" tell. Hanzi never gets letter-spacing (`--tracking-tight` stays Latin-only).

- **2026-09-10** — S0b-1b: added gate #14 `npm run check:design-parity` (`scripts/check-design-parity.mjs`) — asserts the DESIGN.md `tokens.*` ↔ globals.css `:root` 1:1 contract for the mechanical families (layout page-measure/rhythm/gutters/scalars, spacing, radii, size, shadows, transitions, z-index): 40 pairs, bidirectional, whitespace-normalized value equality. Colors/typography/gradients are out of scope (hex↔rgba + variant-array mapping needs a semantic comparator — tracked separately). Wired into CI (the design-gates workflow (removed 2026-12-27)) alongside strict gate #8.

- **2026-09-10** — S0b-1 restructure: moved the 40-entry `components:` catalog OUT of the YAML frontmatter into the `## Component Catalog` body section (markdown table). The frontmatter is now `name` / `description` / `tokens` only. Rationale: `@google/design.md` treats `components:` as a design-TOKEN group, not a registry catalog — the old shape produced 120 lint warnings and blocked a strict spec gate. The machine source of truth is unchanged: `.github/component-registry.json`. Gate #8 (`npm run design:lint`, `tools/design-lint.mjs`) is now STRICT (0 findings) and wired into CI via the design-gates workflow (removed 2026-12-27).

- **2026-08-21** — Audit-rule promotion: `utility-duplicate` moved from advisory to **machine-enforced error** in `tools/design-audit-foundation.mjs` — local/feature CSS may NOT repeat a global utility class (use `className` instead); shared-component CSS is exempt, and a preceding comment documents an intentional custom override. 252 existing findings queued for later epics (see note under § Utility Classes Added).

- **2026-08-20** — Audit-rule promotion: `z-index-raw` + `elevation-no-hairline` moved from advisory to **machine-enforced errors** in `tools/design-audit-foundation.mjs`; noted in § Z-Index Ladder and § Elevation Usage Ladder & Amber Restriction.

- **2026-08-18** — Wave-3 (Icon FE + dashboard demo reconciliation): § Icon System status → **implemented** (shared `Icon` component + `lucide-react ^1.32.0` in `apps/frontend/package.json`); Typography Role Map `h1`/`h2` rows aligned to shipped usage (`h1 = font-2xl/3xl`, `4xl/5xl` reserved hero; `h2 = font-lg/xl`); Global Motion Rule now lists both documented exceptions (Radical/Phonetic Trees + Dashboard quick-tile hover-lift) and adds `--transition-slow` (0.4s — ToggleSwitch) to the motion-resources list.

- **2026-08-18** — Wave 1b-1 (design-system docs layer; owner-voted 2026-08-18): added § Color Roles (semantic role model + text-role tiers + ≤1-saturated-fill budget), § Typography Role Map (display→micro, ADR-009), § Z-Index Ladder, § Icon System (ADR-010 contract), § Spacing & Nesting; documented the new `.lh-*` / `.fw-*` / `.font-3xl..6xl` utilities; formalized the elevation-no-hairline rule; ratified ADR-007–010 (see `docs/guides/design/design-reasoning.md` + `.github/decision-log.json`).

- **2026-08-05** — Story 22.4 review fixes (N1/N4): `UserMenu`/`AppTopBar` are now auth-free (auth threaded via props from `AppLayout`); removed dead `SideNav` `onNavigate`/`mobile` props and `AppTopBar` `leading` slot; popover is a disclosure-style `role="list"` (N6).
- **2026-08-05** — Story 22.4: added `UserMenu` + `AppTopBar` to the `components:` list (single account control + slim top bar); updated `SideNav` (nav-only, phase-gated Learn group + collapsed rail) and flagged `TopNav` as orphaned (Learn tabs moved to the sidebar Learn group).
- **2026-08-02** — Removed `transition-transform` / `transition-width` from the `components:` list (they are CSS utilities in `animations.css`, not React components); the scope-note claim that all listed components are registered in `.github/component-registry.json` is accurate again.
- **2026-08-02** — Clarified catalog scope note: the `components:` list also includes registered feature/domain components (CharacterHub, HubMnemonicSection, TreeRootNode, BranchNode, PhoneticFamilyNode, ClusterCard, ConstituentCharacterChips) documented in their feature docs/design.md (Decision D1).
- **2026-08-02** — Added top-level **Global Motion Rule** (no animation/transition/transform/pseudo-element except shared component variants + the documented Radical/Phonetic Trees exception).
- **2026-08-01** — Added `CharacterHub` + `HubMnemonicSection` to the `components:` list (decision D3); clarified registry scope (catalogs shared presentational components only — decision D1).

---

## Color Roles

PinyinPal uses a **semantic role model** (Carbon-inspired): a color is assigned a _role_ before it is assigned a value, and every role declares which surfaces it may pair with. The role taxonomy:

| Role               | Tokens                                                                                                  | Allowed on                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| **Surface**        | `--canvas`, `--card`, `--surface-light-3/5/8`, `--surface-hover`, `--surface-overlay`                   | background layers                                    |
| **Paper surface**  | `--surface-paper`, `--surface-paper-alt`, `--surface-paper-border`, `--surface-paper-track`             | the long-form reading surface only (ADR-011)         |
| **Border**         | `--hairline` (the one boundary), `--edge-control` (a boundary you can find — controls), `--edge-danger` | dividers / control edges                             |
| **Text**           | `--ink-1/2/3`, `--ink-quiet`, `--ink-wash-subtle/ghost` (role tiers below)                              | text on sanctioned surfaces                          |
| **Paper text**     | `--text-paper-primary/-secondary/-tertiary`                                                             | text on the paper surface only                       |
| **Brand-Accent**   | `--accent-fill`, `--accent-ink`, `--accent-tint`, `--accent-fill-lighter`, `--accent-fill-ink` (amber)  | CTAs, active states, emphasis — sparingly            |
| **Status**         | `--color-success`/`--color-error`/`--color-warn`/`--status-info` (+ `--md-tone-1..5`)                   | status indicators only — never decoration            |
| **XP-Celebration** | `--color-xp`, `--color-xp-bg`, `--color-xp-border` + `--shadow-xp-glow`                                 | completion/celebration only (see Global Motion Rule) |

### Text-role tiers (ADR-008 / Q4)

Contrast is a **token-pair** property: each text role declares a minimum contrast against `--card` (#1e1915 — the binding plane on a dark surface), not a bare opacity.

| Tier        | Token               | Value                    | Contrast role                                                       |
| ----------- | ------------------- | ------------------------ | ------------------------------------------------------------------- |
| `ink-1`     | `--ink-1`           | `#dad3c5`                | body text — **≥4.5:1** (11.70:1 on `--card`)                        |
| `ink-2`     | `--ink-2`           | `#a89a81`                | body text — **≥4.5:1** (6.31:1 on `--card`)                         |
| `ink-3`     | `--ink-3`           | `#8d806a`                | body text — **≥4.5:1** (4.50:1 on `--card` — solved on the card)    |
| `ink-quiet` | `--ink-quiet`       | `#948770`                | information-bearing meta — **≥4.5:1** (5.24:1 canvas / 4.94:1 card) |
| `subtle`    | `--ink-wash-subtle` | `rgba(255,255,255,0.2)`  | **decorative-only + large** — never placeholder text                |
| `ghost`     | `--ink-wash-ghost`  | `rgba(255,255,255,0.05)` | **decorative-only + large** — never placeholder text                |

Rules:

- **`ink-1`/`ink-2`/`ink-3`/`ink-quiet` are the only tiers for information-bearing text** (WCAG 2.2 SC 1.4.3 — small text ≥4.5:1).
- **`--ink-wash-subtle`/`--ink-wash-ghost` are decorative-only** and exempt _by role_ — they must never carry meaning. **Placeholder text must use `ink-quiet` (≥4.5:1)** — SC 1.4.3 explicitly covers placeholders.
- **Allowed-pair discipline:** text roles pair only with sanctioned surfaces; status colors signal status, never decoration; a token's role determines its usage, not its hue.

### The paper surface (ADR-011 decision 2, landed by ADR-012)

The dark register is the **data, wayfinding and task** surface. The **paper surface is the long-form reading page only** — a separate surface, selected per archetype, and **not a light mode**: `--canvas`/`--ink-*` are never re-pointed, there is no theme switch and no user preference (ADR-011 consequence 1, ADR-001 stands).

| Role         | Token                    | Value                    | Contrast on the paper plane / sheet       |
| ------------ | ------------------------ | ------------------------ | ----------------------------------------- |
| Paper plane  | `--surface-paper`        | `#ece2cd`                | —                                         |
| Raised sheet | `--surface-paper-alt`    | `#f4efe3`                | 1.12:1 over the plane                     |
| Grouping     | `--surface-paper-border` | `#dccfae`                | 1.16:1 — grouping, not meaning            |
| Empty track  | `--surface-paper-track`  | ink-1 44% into the sheet | ≥3:1 (the track's own floor)              |
| Body ink     | `--text-paper-primary`   | `#2a231b`                | **12.05:1** / 13.51:1                     |
| Second tier  | `--text-paper-secondary` | `#574e42`                | **6.34:1** / 7.11:1                       |
| Third tier   | `--text-paper-tertiary`  | `#6b6454`                | **4.57:1** / 5.12:1 (solved on the sheet) |

Rules:

- **The register reaches a page through `PageShell`**: `surface="paper"` paints the plane + the default ink from this family. Never re-declare the paper paint in a page's own CSS, and never emulate it by overriding `--canvas`/`--ink-*`.
- **Reading only.** The paper surface is not a general-purpose light surface: a data, task or navigation surface stays on the dark register even when it sits beside a reading page (chrome included).
- **No new accent-on-paper token exists yet.** ADR-011 consequence 4 named `--color-primary-dark` (`#92400E`) as the accent-as-text on paper, but that name was retired in step 1a (`--accent-ink` holds the dark register's amber). An accent-on-paper value therefore needs its own decision — do not improvise one inside a reading page.
- **No type tokens.** The reading page reuses the existing type ladder (`--font-*`/`--lh-relaxed`/`--measure-prose`) — ADR-011 consequence 4.

### Saturation budget — ≤1 filled saturated element per viewport (ADR-007/010 / Q10)

The amber budget (Elevation section, A.3) extends to **all saturated fills** (amber, blue, green, purple, status fills): **at most one filled, saturated element per viewport**. Advisory + rubric criterion today (hardens later). Saturated _borders_ and _text accents_ are exempt; emphasis comes from the neutral elevation ladder + a single concentrated accent, never from stacking saturated fills.

## Typography Role Map

One shared role map (consolidating the per-feature type tables in `radicals`/`review`/`quiz` `docs/design.md` — ADR-009). Every type role maps to a `--font-*` size + a `--lh-*` line-height + a `--fw-*` weight; **no raw `font-size`/`line-height`/`font-weight` literals** in component CSS.

| Role      | Size                           | Line-height    | Weight         | Notes                                                                                                                                                                            |
| --------- | ------------------------------ | -------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| display   | `--font-6xl` (fluid `clamp()`) | `--lh-display` | `--fw-800`     | hero — `--tracking-tight` on Latin only                                                                                                                                          |
| h1        | `--font-2xl/3xl`               | `--lh-display` | `--fw-600/700` | page title (shipped: `font-3xl fw-700` PageHeader; `font-2xl fw-600` PhoneticClusters/Profile/Settings) — `--tracking-tight` on Latin only; `4xl/5xl` reserved for hero surfaces |
| h2        | `--font-lg` / `--font-xl`      | `--lh-tight`   | `--fw-600/700` | section heading (e.g. Dashboard sections `font-lg fw-600`)                                                                                                                       |
| h3        | `--font-2xl`                   | `--lh-tight`   | `--fw-600`     | group heading                                                                                                                                                                    |
| body      | `--font-md`                    | `--lh-normal`  | `--fw-400`     | default (matches `:root`)                                                                                                                                                        |
| meta      | `--font-sm` / `--font-xs`      | `--lh-normal`  | `--fw-400/500` | information-bearing — `--ink-quiet`                                                                                                                                              |
| micro     | `--font-xs`                    | `--lh-normal`  | `--fw-400`     | caption — `--ink-wash-subtle` (decorative-only)                                                                                                                                  |
| long-form | `--font-md`                    | `--lh-relaxed` | `--fw-400`     | prose passages                                                                                                                                                                   |

Notes:

- **Fluid display tiers** (`--font-3xl..6xl`, `clamp()`) — names are stable, values scale with the viewport (Utopia-style). `h1` uses `--font-2xl/3xl`; `4xl/5xl` are reserved for hero surfaces; body/meta/micro use the fixed `--font-xs..2xl` steps.
- **`--lh-display`** (1.08) is the display-heading line-height. Legacy tiers `--lh-1` (1) / `--lh-1-3` (1.3) / `--lh-1-4` (1.4) are retained for existing surfaces only — not for new work.
- **`--fw-*` semantics (ADR-009):** `fw-800` = hero display · `fw-700` = display emphasis · `fw-600` = semibold (buttons, badges, labels) · `fw-500` = medium · `fw-400` = body/default.
- **`--tracking-tight`** (−0.02em) applies to Latin display headings only — never on hanzi glyphs.

## Z-Index Ladder

Stacking order is a **named ladder**, never raw values:

| Layer   | Token         | Value | Used for                        |
| ------- | ------------- | ----- | ------------------------------- |
| content | `--z-content` | 1     | base content layer              |
| chrome  | `--z-chrome`  | 10    | app chrome (top bar / side nav) |
| popover | `--z-popover` | 100   | popovers / dropdowns / menus    |
| modal   | `--z-modal`   | 200   | modal overlays                  |
| toast   | `--z-toast`   | 300   | toasts (highest)                |

**Rule:** raw `z-index` is **forbidden** in component CSS — use the `--z-*` ladder only. Pair the ladder with stacking-context discipline (`min-width: 0` on flex/grid children, explicit `isolation` where layers meet).

> **Machine-enforced (error):** the `z-index-raw` rule reports any raw `z-index` literal as an **error** — the ladder is enforced by spine's audit (`design-audit.mjs`, which `tools/design-audit-foundation.mjs` spawns), not just by convention.

## Icon System

**Status:** Implemented — the shared `Icon` component and its `lucide-react` dependency (`^1.32.0` in `apps/frontend/package.json`) are in the repo; emoji remains the interim icon set only on surfaces not yet covered by `Icon`.

The icon system is a **Lucide-wrapped `Icon` shared component** (`apps/frontend/src/shared/components/Icon/`). Contract:

| Property   | Contract                                                                        |
| ---------- | ------------------------------------------------------------------------------- |
| Source     | Lucide (ISC license, tree-shakable); record the icon source in DESIGN.md/README |
| Rendering  | `currentColor` — inherits surrounding text color, never a hardcoded fill        |
| Stroke     | 1.5px stroke (Lucide default)                                                   |
| Size       | 16–24px                                                                         |
| Decorative | `aria-hidden="true"` — purely visual, no meaning                                |
| Meaningful | `role="img"` + accessible `title` — carries meaning (WCAG 2.2)                  |

**Emoji rule (ADR-010 / Q8):** emoji is **forbidden** as an icon once a surface is covered by the `Icon` component (nav, recurring actions). Migrate surface-by-surface; a surface is covered → its emoji usage must be replaced in the same change.

## Spacing & Nesting

Spacing runs on the 8px grid (`--space-xs` 8 · `--space-sm` 12 · `--space-md` 16 · `--space-lg` 24 · `--space-xl` 32 · `--space-2xl` 40). **Proximity = hierarchy:** spacing tightens as you nest deeper — the outer shell is the roomiest, the innermost chip the tightest.

| Level         | Padding       | Example                        |
| ------------- | ------------- | ------------------------------ |
| Outer shell   | `p-xl` (32px) | page/section container         |
| Inner section | `p-lg` (24px) | grouped block within the shell |
| Card          | `p-md` (16px) | `Card` / `Box` surfaces        |
| Chip          | `p-xs` (8px)  | `Chip`, `Badge`, inline tokens |

Rules:

- **Nesting tightens:** a child's padding/gap must be ≤ its parent's — a child may never be roomier than its parent.
- **Child gap must not exceed parent gap** (nesting-inversion advisory).
- **12px half-step (`--space-sm`) is sanctioned for dense controls only** (compact rows, filter bars, inline clusters) — not a general spacing step.
- Prefer `.gap-*` / `.p-*` / `.px-*` / `.py-*` utilities over inline `gap:`/`padding:` (design-audit enforces token usage).

---

## Elevation Usage Ladder & Amber Restriction

**Policy (A.2/A.3 — precision-minimal refinement, corrected 2026-12-13):** the amber family is **`--shadow-xp-glow` only**, and it is spent on XP-completion celebration (sole read: `ExampleCharCell.css:42`). **Resting elevation is `none`**: the six elevation shadows moved to `none` on 2026-10-24 (`tokens.elevation` above), so there is no neutral shadow family left to assign, and `--shadow-md/lg/sm`, `--shadow-elevated-1..3` and `--surface-border-subtle` are **retired names** recorded in `tools/spine-token-names.json`.

| Surface                                                                 | Elevation                                                  | Hairline?       |
| ----------------------------------------------------------------------- | ---------------------------------------------------------- | --------------- |
| Browse cards (Box `dark`/`card`, quick-access tiles, focal cards)       | **none**                                                   | ✅ `--hairline` |
| Dropdown menu, WordSheet, CharacterSheet, `box-elevated`, `card-raised` | **none**                                                   | ✅ `--hairline` |
| Modal surface, future toasts                                            | **none**                                                   | ✅ `--hairline` |
| Focus-task surfaces (Review/Quiz task cards)                            | **none** (flat — ADR-004)                                  | ✅ `--hairline` |
| Hover-lift (`.hover-lift`, `.hover-lift-md`, `.hover-lift-sm`)          | **none** — `translateY(-2px)`, and the rules set no shadow | —               |
| XP completion (`.progress-fill[100%]`, `ExampleCharCell`)               | amber `--shadow-xp-glow`                                   | —               |

The hairline column is `--hairline` for Mandarin's own CSS (`globals.css`) and `--sp-hairline` inside spine's components; both are the same role, and `.border-surface-subtle` emits the former.

**Amber-restriction rule (machine-enforced):** every **resting** amber-shadow usage is forbidden; only XP-completion states may carry the amber family. The complete redefinition list (Phase A) is recorded in `docs/guides/design/design-reasoning.md` ADR-007.

> **Machine-enforced (error):** the `resting-amber-shadow` rule reports the amber `--shadow-xp-glow` family in any rule that isn't an XP-completion class as an **error**. The rule is implemented in spine's audit — `design-audit.mjs` in the spine repo — which `tools/design-audit-foundation.mjs` spawns and forwards to; the wrapper adds no rules of its own.

**Elevation-no-hairline rule (ADR-007):** every elevated surface in the rows above (Browse cards, popovers/dropdowns, modal/toasts) **must carry the hairline** — an elevation token without its hairline border is a violation. Focus-task flat surfaces (ADR-004) also carry the hairline to separate the task card from the canvas.

> **Machine-enforced, with no subjects today:** the `elevation-no-hairline` rule exists (spine's `design-audit.mjs`) and its predicate keys on `var(--elevated)`, accepting `--hairline` or the retired `--surface-border-subtle` in the same rule. But spine ships `--sp-elevated: none` and **no rule in this app reads `var(--elevated)`** — measured 2026-12-13: zero occurrences — so the rule has nothing to inspect and the obligation is carried by this table, not by the audit. Binding it for real needs an `--elevated` alias in Mandarin's token layer; that is a follow-up, not a rename.

## Utility Classes Added

| Class                                                        | Purpose                                                                                                     |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `.mt-xs`                                                     | `margin-top: var(--space-xs)`                                                                               |
| `.mt-md`                                                     | `margin-top: var(--space-md)`                                                                               |
| `.mb-xl`                                                     | `margin-bottom: var(--space-xl)`                                                                            |
| `.max-w-320`                                                 | `max-width: 320px`                                                                                          |
| `.max-w-450`                                                 | `max-width: 450px`                                                                                          |
| `.border-surface-subtle`                                     | `border-color: var(--hairline)` (the class kept its name; the token it reads is `--hairline`)               |
| `.tracking-tight`                                            | `letter-spacing: var(--tracking-tight)`                                                                     |
| `.lh-1` / `.lh-tight` / `.lh-normal` / `.lh-1-3` / `.lh-1-4` | `line-height: var(--lh-*)` ladder (ADR-009)                                                                 |
| `.fw-400` … `.fw-800`                                        | `font-weight: var(--fw-*)` ladder — 400 body / 500 medium / 600 semibold / 700 display / 800 hero (ADR-009) |
| `.font-3xl` … `.font-5xl`                                    | `font-size: var(--font-*)` fluid display tiers (`clamp()`) — ADR-009                                        |

> **Pruned rungs (2026-12-13):** `.lh-relaxed`, `.lh-display` and `.font-6xl` were removed because nothing emitted
> them. The **tokens** stay — `--lh-relaxed` and `--font-6xl` are still read directly by component CSS, which is the
> vocabulary that matters; only the unused accessor class went. Re-add a rung when a feature needs the class name.

> **Machine-enforced (error):** the `utility-duplicate` rule reports any local CSS property that repeats one of the global utility classes above as an **error** — prefer the global `className`, don't re-declare tokens in local CSS. The rule lives in spine's audit (`design-audit.mjs`), which `tools/design-audit-foundation.mjs` spawns; it is not implemented in the wrapper, which is why grepping this repo for the rule name finds only prose. Two sanctioned escapes: (1) **shared-component CSS** (`shared/components/`) bundles multi-property variant classes and is exempt; (2) a **custom case** may carry a preceding comment explaining why the local override is needed.

---

## Global Motion Rule

**No animation, transition, transform, or pseudo-element motion in feature/component CSS** unless it is one of:

1. A **shared component variant** — interaction styles owned by shared components (`Button`, `Chip`, etc.) and their CSS.
2. The **two documented exceptions** — (a) the Radical / Phonetic Trees expand/collapse animation (next section) and (b) hover-lift: the shared `.hover-lift` / `.hover-lift-sm` utilities, which set `transform: translateY(-2px)` on hover and **no shadow** (their rules transition `box-shadow` but never declare one). They are used by the pictograph gallery card, the pinyin tone input, the quiz audio button and the passage card. The `.dashboard-quick-btn.btn-tag:hover` rule this exception used to name no longer exists in the tree (measured 2026-12-13: zero occurrences), and its amber `--shadow-md` went with the elevation family.

Concretely: never add `transition:`, `animation:`, `@keyframes`, `transform:`, or `::before`/`::after` motion to feature-local CSS. The only motion resources available are `--transition-fast` (0.2s ease), `--transition-normal` (0.3s ease), and `--transition-slow` (0.4s ease — ToggleSwitch knob slide) plus the `transition-transform` / `transition-width` utilities in `animations.css` — reserved for shared variants and the two documented exceptions below.

---

## Radical / Phonetic Trees — Documented Animation Exception

The Radicals feature (`apps/frontend/src/features/radicals/`) renders mastery trees
(`Phase3TreeView`) and phonetic-family trees (`PhoneticTreeView`) from three
feature-local tree components:

| Component            | File                                | Role                                                        |
| -------------------- | ----------------------------------- | ----------------------------------------------------------- |
| `TreeRootNode`       | `components/TreeRootNode.tsx`       | Mastered radical root with expandable character branches    |
| `BranchNode`         | `components/BranchNode.tsx`         | Character row (glyph/pinyin/meaning) within a branch column |
| `PhoneticFamilyNode` | `components/PhoneticFamilyNode.tsx` | Expandable phonetic family (glyph/pinyin/meaning + members) |

### Why this is an EXCEPTION to the no-animation rule

Tree expand/collapse and hover affordances **require CSS transitions** to read as
tree structure. These are one of the two documented exceptions to the global
no-animation rule (the other is the Dashboard quick-tile hover-lift above),
scoped to the `.tree-root-node__*` and `.phonetic-family-node__*` classes only.
Everything else (tokens, spacing, typography) still uses global utilities and
DESIGN.md tokens.

### Special styling (component-local, token-based)

| Style                             | Where                                                                                                                                                                                                                    |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tree connector lines              | `BranchNode.css` — `.branch-node__connector` + `.branch-node--with-connector::before` (absolute `::before` rail, directional `border-left`/`border-bottom` in `var(--surface-border)`, corner radius `var(--radius-md)`) |
| Expand/collapse chevron           | `TreeRootNode.css` — `.tree-root-node__chevron--expanded { transform: rotate(90deg) }` with `transition-transform` utility                                                                                               |
| Expand/collapse arrow             | `PhoneticFamilyNode.css` — `.phonetic-family-node__arrow--expanded { transform: rotate(90deg) }` + `transition: transform var(--transition-fast)`                                                                        |
| Branch reveal animation           | `TreeRootNode.css` — `grid-template-rows: 0fr → 1fr` on `.tree-root-node__branches` / `--expanded`                                                                                                                       |
| Member rail                       | `PhoneticFamilyNode.css` — `.phonetic-family-node__members { border-left: 2px solid var(--surface-border) }`                                                                                                             |
| Token hover (header / member row) | `var(--color-primary-bg-light)` background + `var(--radius-md)` on hover (`.phonetic-family-node__header`, `__member-row`, `.branch-node`)                                                                               |
| Toggle hover color                | `TreeRootNode.css` — `.tree-root-node__toggle:hover { color: var(--color-primary-light) }`                                                                                                                               |

All tree components compose shared `Box`/`Button` primitives with utility classes;
the special styles above are the only component-local CSS and are token-driven.

---

## Token Pill Patterns — Single-Feature Local Styles (documented, not shared)

Two inline token styles are used in **exactly one feature** each. Per the
SHARED-ONLY-IF-CROSS-FEATURE rule they stay local (no shared component), but are
documented here as known patterns:

### Bookmark ★ / ☆ (retired with the readers library)

Epic 54 / Story 54-2 removed the library grid (`PassageCard`) that drew the bookmark
star. The read list (`ReadList`) shows a text's title, share and "Read" only. The
Radicals feature's `★` is a different semantic and was never shared with readers.

### Completion (readers read list)

The read list says "Read" after a text's title when the learner finished it (Epic 54 /
Story 54-2). This is text, not a `✓` glyph, so no icon token is involved. Other
features' `text-success` (quiz pass/fail, review results, foundations correct-answer)
are conditional correctness states and are not reused here.

If a second feature ever needs a bookmark-star or completion-check indicator,
promote it to a shared `Badge`/icon variant at that time (update registry +
this file in the same commit).

## Component Catalog

Human catalog of registered shared + feature components. **The machine source of
truth is `.github/component-registry.json`** (registry + storybook contract enforced
by `check-registry-stories`). Components live under `shared/components/` or their
feature folder; feature containers not registered here live in feature folders
only (Decision D1).

**The File column names the owner, not a path.** A cell reading ``spine `X` `` means
the component is `@coji831/spine-react`'s export `X`, imported directly from that
package at the call site (there is no barrel re-export; `shared/components/index.tsx`
exports only Mandarin's own components); the source is in the installed package, so
there is no path in this repo to cite. A path means Mandarin owns the file. This
column said local paths for the 16 migrated components until 2026-12-13, when a
measurement found all 16 pointed at deleted files — `check:doc-links` never checked
them, because it resolves only the rule surface.

| Component                 | File                                                                                            | Description                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button                    | `apps/frontend/src/shared/components/Button/Button.tsx`                                         | Primary gradient button with hover lift + focus-visible ring. Supports keyboard (onKeyDown/onKeyUp) and aria-expanded for accessible toggles.                                                                                                                                                                                                                                                                   |
| Chip                      | spine `Chip`                                                                                    | Shared chip with interactive (<button>, aria-pressed on active, hover/focus-visible) and non-interactive (<span>, no toggle semantics) modes. Composes glyph/subtitle/label/icon/count slots. No-motion rule: hover/focus-visible styling only when interactive; transitions limited to colors (transition-colors) — no transform/animation.                                                                    |
| Input                     | spine `Input`                                                                                   | Styled input with dark theme, focus ring, and error state                                                                                                                                                                                                                                                                                                                                                       |
| LoadingScreen             | `apps/frontend/src/shared/components/LoadingScreen/LoadingScreen.tsx`                           | Full-page loading spinner with optional message                                                                                                                                                                                                                                                                                                                                                                 |
| ErrorScreen               | `apps/frontend/src/shared/components/ErrorScreen/ErrorScreen.tsx`                               | Full-page error display with retry action                                                                                                                                                                                                                                                                                                                                                                       |
| GuestUpsell               | `apps/frontend/src/shared/components/GuestUpsell/GuestUpsell.tsx`                               | Presentational sign-in upsell card for guest-gated features. Callers gate on useAuth().isAuthenticated; the card has no auth logic and its CTA navigates to the register page by default (override via `to`). Reused by ReviewPromptCard, HubMnemonicSection, and ReviewView.                                                                                                                                   |
| Progress                  | spine `Progress`                                                                                | Progress bar with completion celebration animation                                                                                                                                                                                                                                                                                                                                                              |
| FilterChip                | `apps/frontend/src/shared/components/FilterChip/FilterChip.tsx`                                 | Toggleable filter chip for content filtering; selected state shows a primary tint (bg + border + text) + aria-pressed.                                                                                                                                                                                                                                                                                          |
| Switch                    | spine `Switch`                                                                                  | Toggle switch for binary settings                                                                                                                                                                                                                                                                                                                                                                               |
| ContentBrowser            | `apps/frontend/src/shared/components/ContentBrowser/ContentBrowser.tsx`                         | Content browser for navigating learning materials. The active-filter count badge delegates to the shared Chip component (non-interactive, count slot).                                                                                                                                                                                                                                                          |
| Box                       | spine `Box`                                                                                     | Generic layout container. Preferred over raw <div>. 21 variants (`card-elevated` added 2026-09-10), 7 padding sizes, `radius` prop (sm/md/lg).                                                                                                                                                                                                                                                                  |
| Modal                     | spine `Modal`                                                                                   | Controlled overlay dialog with backdrop, close on Escape, size variants (sm/md/lg).                                                                                                                                                                                                                                                                                                                             |
| Card                      | spine `Card`                                                                                    | Content card with title, subtitle, optional icon/badge/locked state. The optional badge delegates to the shared Badge component (variant primary).                                                                                                                                                                                                                                                              |
| Tabs                      | spine `Tabs`                                                                                    | Tab navigation bar with panel content slot and optional lock states. Supports default and underline variants.                                                                                                                                                                                                                                                                                                   |
| Textarea                  | spine `Textarea`                                                                                | Controlled multiline text input with dark theme, focus ring, and character limit.                                                                                                                                                                                                                                                                                                                               |
| Spinner                   | spine `Spinner`                                                                                 | Loading spinner indicator. Sizes: sm/md/lg, customizable color.                                                                                                                                                                                                                                                                                                                                                 |
| Skeleton                  | spine `Skeleton`                                                                                | Content placeholder shimmer for loading states.                                                                                                                                                                                                                                                                                                                                                                 |
| Dropdown                  | `apps/frontend/src/shared/components/Dropdown/Dropdown.tsx`                                     | Dropdown select menu with controlled value.                                                                                                                                                                                                                                                                                                                                                                     |
| Grid                      | spine `Grid`                                                                                    | CSS Grid layout container with auto-fill support.                                                                                                                                                                                                                                                                                                                                                               |
| SearchField               | spine `SearchField`                                                                             | Search input with search icon and clear button.                                                                                                                                                                                                                                                                                                                                                                 |
| SideNav                   | `apps/frontend/src/shared/components/SideNav/SideNav.tsx`                                       | The five tabs as a left rail above 767px (collapsed icon rail in Focus mode); reads `shared/constants/tabs.ts`. Nav-only, no lock state.                                                                                                                                                                                                                                                                        |
| BottomNav                 | `apps/frontend/src/shared/components/BottomNav/BottomNav.tsx`                                   | The five tabs as a phone bottom bar (767px and below), in the flex flow after `<main>`. Local until spine#2.                                                                                                                                                                                                                                                                                                    |
| PageLinks                 | `apps/frontend/src/shared/components/PageLinks/PageLinks.tsx`                                   | A named row of plain page links, 44px targets (spine `TextLink` around a router `Link`). Holds reachability until each host page is rebuilt.                                                                                                                                                                                                                                                                    |
| Sheet                     | `apps/frontend/src/shared/components/Sheet/Sheet.tsx`                                           | Modal sheet on spine `Modal`: bottom of the screen on a phone, side panel above 767px; 44px Close. Local until spine#3.                                                                                                                                                                                                                                                                                         |
| AppTopBar                 | `apps/frontend/src/shared/components/AppTopBar/AppTopBar.tsx`                                   | The Menu button (a `Sheet` of links), on the title row of screens with tabs; a slim top bar with a Close link on screens without them; auth threaded in as a prop, no feature import.                                                                                                                                                                                                                           |
| PageHeader                | `apps/frontend/src/shared/components/PageHeader/PageHeader.tsx`                                 | Precision-minimal page header (hub-launcher). Renders the page's single <h1> with optional eyebrow, description, and a top-right CTA slot (≤1 primary Button). No border, no background.                                                                                                                                                                                                                        |
| TopNav                    | `apps/frontend/src/shared/components/TopNav/TopNav.tsx`                                         | Orphaned component — the Learn tabs it held are gone; phase-driven navigation locks are not a sanctioned pattern (A25 / BM-1 L6). The lock props are dead and must not be wired up.                                                                                                                                                                                                                             |
| FilterControls            | `apps/frontend/src/shared/components/FilterControls/FilterControls.tsx`                         | Filter bar with multiple FilterChips, search, and reset.                                                                                                                                                                                                                                                                                                                                                        |
| RadioGroup                | spine `RadioGroup`                                                                              | Radio button group for single-selection from options.                                                                                                                                                                                                                                                                                                                                                           |
| TextLink                  | spine `TextLink`                                                                                | Inline button styled as a link. For form-switch actions where Router links won't work.                                                                                                                                                                                                                                                                                                                          |
| CharacterStrokePlayer     | `apps/frontend/src/shared/components/CharacterStroke/CharacterStrokePlayer.tsx`                 | Stroke animation player. Full mode for practice, mini mode for embedding.                                                                                                                                                                                                                                                                                                                                       |
| CharacterHub              | `apps/frontend/src/features/character-hub/components/CharacterHub/CharacterHub.tsx`             | Character Detail Hub overlay — modal with character info, stroke animation, audio, radicals, and actions. Feature container (calls hooks/services) — see features/character-hub/docs/design.md.                                                                                                                                                                                                                 |
| HubMnemonicSection        | `apps/frontend/src/features/character-hub/components/HubMnemonicSection/HubMnemonicSection.tsx` | Feature component — Phase-gated mnemonic story section for CharacterHub. Displays, generates, and edits AI-powered mnemonic stories. Feature container — see features/character-hub/docs/design.md.                                                                                                                                                                                                             |
| AnimationCanvas           | `apps/frontend/src/shared/components/CharacterStroke/AnimationCanvas.tsx`                       | Canvas-based stroke order animation container.                                                                                                                                                                                                                                                                                                                                                                  |
| ClassificationBadge       | `apps/frontend/src/shared/components/ClassificationBadge.tsx`                                   | Pill badge for character classification types (pictograph, phono_semantic, etc.) with color-coded variants.                                                                                                                                                                                                                                                                                                     |
| MnemonicCard              | `apps/frontend/src/shared/components/MnemonicCard/MnemonicCard.tsx`                             | Classification-aware mnemonic story card. Selects among 4 sub-layouts — PictographLayout (etymology + visualize), PhonoSemanticLayout (meaning/sound clue grid), CompoundIdeographLayout (component breakdown), SimpleIdeographLayout (concise + story) — based on character classification. Header shows ClassificationBadge; footer shows regeneration guidance. Loading/generating skeleton states included. |
| Badge                     | spine `Badge`                                                                                   | Shared token pill for inline metadata labels (HSK level, tags, counts). Variants: primary (bg-primary-bg / text-primary), surface (bg-surface-hover / text-primary), accent (bg-primary-bg-medium / text-primary-light). Migrated from 3 feature-inlined HSK badge styles (readers, word-hub, phonetic-clusters).                                                                                               |
| TreeRootNode              | `apps/frontend/src/features/radicals/components/TreeRootNode.tsx`                               | Radical tree root node — a mastered radical with expandable character branches. Tree EXCEPTION: chevron rotate(90deg) + grid-template-rows expand/collapse animation (see Radical/Phonetic Trees section). The character-count pill delegates to the shared Chip component (non-interactive, count slot).                                                                                                       |
| BranchNode                | `apps/frontend/src/features/radicals/components/BranchNode.tsx`                                 | Character branch node — horizontal row with glyph, pinyin, meaning, audio button, and Hub link. Tree EXCEPTION: ::before vertical rail + corner connector tree lines (see Radical/Phonetic Trees section).                                                                                                                                                                                                      |
| PhoneticFamilyNode        | `apps/frontend/src/features/radicals/components/PhoneticFamilyNode.tsx`                         | Expandable phonetic family node — phonetic glyph, pinyin, meaning, character count, and expandable member list with ClassificationBadge. Tree EXCEPTION: arrow rotate(90deg) + border-left member rail (see Radical/Phonetic Trees section).                                                                                                                                                                    |
| ClusterCard               | `apps/frontend/src/features/phonetic-clusters/components/ClusterCard.tsx`                       | Phonetic cluster card — large pattern glyph, pinyin/description, pronunciation note, HSK badges (shared Badge accent variant), a member character grid using the shared Chip component (interactive, opens hub), and a member-count chip using the shared Chip component (non-interactive, count slot).                                                                                                         |
| ConstituentCharacterChips | `apps/frontend/src/features/word-hub/components/ConstituentCharacterChips.tsx`                  | Character chips for a word's constituent characters (glyph + pinyin + meaning) — delegates to the shared Chip component (interactive, surface variant) and opens the Character Detail Hub via openHub.                                                                                                                                                                                                          |
