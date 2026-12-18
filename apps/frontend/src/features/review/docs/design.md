---
purpose: Design spec for strategy-pattern SRS review sessions — flip-card practice across content types
status: active
last-verified: 2026-12-18
type: design
---

# Feature: Review — Design Spec

**Last Updated:** 2026-12-18 (Story 35-15 AC9 writing-subset copy on the Standard HSK review surfaces)
**Status:** Reviewed

---

## Figma Reference

- **File:** (not yet linked — add Figma file URL here)
- **Frame:** Review Session

---

## Layout

The review feature has two views controlled by URL params:

| URL                                 | View           | Purpose                 |
| ----------------------------------- | -------------- | ----------------------- |
| `/practices/review`                 | `ReviewPicker` | Source + type selection |
| `/practices/review?type=T&filter=F` | `ReviewView`   | Active review session   |

Epic 35 / Story 35-12 (A28(1)): `ReviewPicker` lives only on the `ReviewPage`
overview entry. `ReviewView` no longer imports or renders it; the `case "pick"`
branch is removed and the pre-auto-start frame shows the existing
`LoadingScreen`.

### Writing-subset copy (Epic 35 / Story 35-15, AC9)

- **Constant:** `WRITING_SUBSET_COPY` in
  `features/review/constants/writingSubset.ts` (exported via
  `features/review/constants/index.ts` and the feature barrel) — single source,
  exact string:
  `"Official HSK 1–2 Writing Subset: 100 chars (80% of study focuses on recognition)"`
  (en dash U+2013 in `1–2`, colon after "Subset", parentheses around the
  80 % clause; never reword).
- **Render 1:** `/practices/review` overview entry — a static text line inside
  `PageStack`, directly beneath the `PageHeader` description and before
  `ReviewPicker`. No new component; `PageHeader` keeps its existing
  title/description/no CTA.
- **Render 2:** `ReviewComplete` — the same static text line above the CTA
  cluster.
- **Gate:** shown only when `phaseGate.track === "standard_hsk"` (read through
  the existing `shared/hooks/usePhaseGate`; no new hook/service). Loading, a
  `null` gate, `fast_casual`, and guests (no track) render nothing.
- **No unbadged immersion control:** no control matching `/immersion/i` exists
  in the frontend source (asserted by
  `src/__tests__/ac9-no-unbadged-immersion-control.test.ts`, with rendered
  surface checks in the `ReviewPage` / `ReviewComplete` tests).

### Content Types (canonical queue values)

Epic 35 / Story 35-3 (D7): `ReviewPicker` and every deep-link emit canonical
`SRS_ITEM_TYPES` values. Legacy aliases (`pinyin`, `tones`, `radicals`,
`char-radical`) still resolve on deep-link parsing (`ReviewPage`) and
server-side.

| Picker card  | `?type=` value      | Strategy / step                  |
| ------------ | ------------------- | -------------------------------- |
| Pinyin       | `pinyin-syllable`   | `pinyin-syllable` → `pinyin`     |
| Tones        | `tone-syllable`     | `tone-syllable` → `tone`         |
| Radicals     | `radical`           | `radical` → `option`             |
| Char→Radical | `character-radical` | `character-radical` → `pinyin`   |
| (no card)    | `word`              | reuses `pinyin` (registry alias) |

`word` is the fifth SRS type (deep-link only, no picker card): its strategy is
the pinyin strategy, and guests derive `word` items from the public syllable
pool in `guestReviewSource` (session-local, no SRS).

---

## Architecture (Strategy Pattern)

Review uses a **Strategy Pattern** similar to quiz:

- `ReviewStrategy` interface defines steps per content type
- Strategies: `pinyin`, `character` (multiple review modes per type)
- Step flow: `pinyin` → `tone` / `option` → `result`

---

## Components

| Component                | Source                           | Notes                                                                  |
| ------------------------ | -------------------------------- | ---------------------------------------------------------------------- |
| `ReviewPage`             | `pages/practices/ReviewPage.tsx` | URL-driven router between picker and session                           |
| `ReviewPicker`           | Custom in `components/`          | Content type + source filter selection (ReviewPage overview only)      |
| `ReviewView`             | Custom in `components/`          | Session orchestrator (no picker branch — A28(1))                       |
| `ReviewCard`             | Custom in `components/`          | Step-based card container (React.memo)                                 |
| `ReviewCardPinyinInput`  | Custom in `components/`          | Pinyin input step                                                      |
| `ReviewCardToneSelect`   | Custom in `components/`          | Tone selection step                                                    |
| `ReviewCardOptionSelect` | Custom in `components/`          | Multiple choice option step                                            |
| `ReviewCardResult`       | Custom in `components/`          | Result step with correct/incorrect mark (shared `Icon`) + A/G/E rating |
| `ReviewComplete`         | Custom in `components/`          | Session complete summary (Standard HSK writing-subset line, AC9)       |
| `ReviewLaunchCard`       | Custom in `components/`          | Launch card in picker                                                  |

### Step Flow

```
ReviewCard
├── step="pinyin"     → ReviewCardPinyinInput (show character + audio + pinyin input)
├── step="tone"       → ReviewCardToneSelect (show character + tone buttons)
├── step="option"     → ReviewCardOptionSelect (show character + multiple choice)
└── step="result"     → ReviewCardResult (show correct answer + rating buttons)
```

### States

| State                | Handling                                    |
| -------------------- | ------------------------------------------- |
| **Loading initial**  | Checking available review sources           |
| **Picker default**   | Type selector + source filter options       |
| **Picker empty**     | No items available for selected type/source |
| **Session active**   | Step-based card flow                        |
| **Session complete** | ReviewComplete summary                      |
| **Error**            | Error message with retry                    |

---

## Shared Components Reused

| Component | Source                     |
| --------- | -------------------------- |
| `Button`  | `shared/components/Button` |

---

## Design Tokens Used

### Colors

| Token   | CSS Variable      | Usage                      |
| ------- | ----------------- | -------------------------- |
| Success | `--color-success` | Correct answer ✅          |
| Error   | `--color-error`   | Wrong answer ❌            |
| Primary | `--accent-fill`   | Interactive elements       |
| —       | `--ink-1`         | Character glyph, headings  |
| —       | `--ink-2`         | Instructions, meaning text |
| —       | `--ink-quiet`     | Hint text                  |
| —       | `--card`          | Card background            |

### Typography

| Element         | Class       | Size |
| --------------- | ----------- | ---- |
| Character glyph | `.font-4xl` | 36px |
| Pinyin          | `.font-lg`  | 16px |
| Meaning         | `.font-md`  | 14px |
| Rating buttons  | `.font-sm`  | 12px |

### Layout Classes

| Class                             | Usage                                  |
| --------------------------------- | -------------------------------------- |
| `.review-card`                    | Review card container (defined in CSS) |
| `.flex-col-center`                | Centered column                        |
| `.gap-sm` / `.gap-md` / `.gap-lg` | Flex gaps                              |
| `.p-md` / `.p-lg` / `.p-xl`       | Padding                                |

### Step-specific CSS

| File                        | Purpose            |
| --------------------------- | ------------------ |
| `ReviewCard.css`            | Review card layout |
| `ReviewCardPinyinInput.css` | Pinyin input step  |
| `ReviewCardToneSelect.css`  | Tone select step   |
| `ReviewCardResult.css`      | Result step layout |
| `ReviewComplete.css`        | Completion summary |

---

## Visual Acceptance Criteria

- [ ] Picker shows available content types with item counts
- [ ] Source filter shows Due / Recent / All with counts
- [ ] Card shows character glyph prominently with pinyin + meaning
- [ ] Pinyin step shows input field + submit + audio button
- [ ] Tone step shows 1–5 tone buttons
- [ ] Option step shows multiple choice options
- [ ] Result step shows correct/incorrect mark + correct answer + A/G/E rating
- [ ] Session complete shows summary stats
- [ ] All colors reference CSS variables
- [ ] WCAG AA contrast ratios
- [ ] ARIA labels on all interactive elements (audio, tone buttons, rating)
- [ ] Keyboard navigable (Tab, number keys for tones/ratings)
- [ ] Verified via Playwright browser screenshot
