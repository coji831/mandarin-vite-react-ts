---
purpose: "Story 49-5 - wire the script preference into the other character-display surfaces"
status: completed
last-verified: 2026-12-23
type: story
---

# Story 49-5: Other character-display surfaces

**Status:** completed

## Requirement

**As a** learner, **I want** hubs, browse and learn surfaces to show my chosen script, **so that** the app is consistent.

Owner of the work: frontend-engineer. Needs 49-3. Decisions D5 to D7 apply.

### Acceptance criteria

- [x] Switching the script changes the text on the listed surfaces; simplified mode is unchanged.
- [x] Radical content uses `radical()`; the Character Hub badge follows the design note.
- [x] The animation search input accepts traditional text through `canonical()`.
- [x] Writing practice and the stroke player stay simplified.
- [x] The features are swept for missed Han text and a surface table is recorded for `epic-close`.

### Rules

Surfaces (under `apps/frontend/src/features/` unless marked; `.tsx` names):

- `character-hub`: HubIdentityCard, HubRadicalSection, HubCommonWords, HubMnemonicSection. `word-hub`: WordHub, ConstituentCharacterChips, MeasureWordSection. `lexical-hub`: HubSheet.
- Shared: MnemonicCard layouts, ContentBrowser ContentCard (`radical()` for radical content).
- `radicals`: BranchNode, CharacterListNode, ExampleCharCell, PhoneticFamilyNode, RadicalCard, RadicalChipPicker, RadicalDetailContent, TreeRootNode, Phase3TreeView. `pages/learn/radicals`: RadicalsPage.
- `phonetic-clusters`: ClusterCard. `grammar`: GrammarCard, GrammarHub. `chengyu`: ChengyuCard, ChengyuHub.
- `foundations`: PictographGallery, PictographMatchGame, SuggestionPanel, CharacterSearchBar, BlueprintStepBody, DetailPanel (also check CombinationDisplay, ToneCell, SlidingPinyinGrid), BasicStrokesGrid, StrokeRulesList, StrokeReferenceContent (display text only), SandhiDrill, ToneChangeRules, TonePairDrills.
- `goal-router`: GoalRouterPreviewStep. `made-for-you`: MadeForYouPanel. `explain`: ExplainSlotView. `assistant`: TurnBubble (assistant role only). `dashboard`: DashboardSections, RecommendationStrip.

The lists come from a pattern search and are a floor, not the limit of the sweep.

## Surface table

| Surface                                                                                                                                                                                                                                                                                      | Converted / deliberately not                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Character Hub: identity glyph, badge, etymology; radical chips; common words; mnemonic section labels                                                                                                                                                                                        | converted                                                            |
| Character Hub: HubCharacterCard stroke player                                                                                                                                                                                                                                                | not: stroke practice (D7)                                            |
| Character Hub: HubReadings, HubActions                                                                                                                                                                                                                                                       | not: pinyin and English only                                         |
| Word hub (glyph, definitions, chips, measure words) and HubSheet names                                                                                                                                                                                                                       | converted (`radical()` for radical entries)                          |
| MnemonicCard layouts and stories; ClassificationBadge etymology tooltip (swept in)                                                                                                                                                                                                           | converted                                                            |
| MnemonicCard radical pills                                                                                                                                                                                                                                                                   | not: they show radical ids                                           |
| MnemonicEditing textarea                                                                                                                                                                                                                                                                     | not: the learner edits the stored text (D7)                          |
| ContentBrowser cards                                                                                                                                                                                                                                                                         | converted (`radical()` for radical and phonetic items)               |
| Radicals: BranchNode, CharacterListNode, ExampleCharCell, PhoneticFamilyNode, RadicalCard, RadicalChipPicker, RadicalDetailContent, TreeRootNode, Phase3TreeView                                                                                                                             | converted (`radical()` for radical glyphs and phonetic components)   |
| Radical variant forms                                                                                                                                                                                                                                                                        | not: the list shows the forms themselves                             |
| RadicalsPage, RadicalGrid, RadicalTreesTab                                                                                                                                                                                                                                                   | not themselves: they paint no Chinese (hub requests stay simplified) |
| Phonetic clusters, grammar card and hub, chengyu card and hub                                                                                                                                                                                                                                | converted                                                            |
| Foundations: pictograph gallery and match game, suggestion buttons, blueprint radicals and characters, pinyin detail panel, basic strokes, stroke rules and suggested characters, sandhi drill, tone change rules, tone pair drills, tone contour card (swept in), TonesTab intro (swept in) | converted                                                            |
| Foundations search input                                                                                                                                                                                                                                                                     | accepts traditional text through `canonical()`                       |
| Foundations: CombinationDisplay, ToneCell, SlidingPinyinGrid, initials and finals grids                                                                                                                                                                                                      | not: pinyin only                                                     |
| Writing practice (TraceWizard, SubsetPicker), CharacterStrokePlayer and its animation panel                                                                                                                                                                                                  | not: D7                                                              |
| Goal router preview, made-for-you lesson, explain body and candidates, dashboard resume row and recommendations                                                                                                                                                                              | converted                                                            |
| Assistant: assistant turns and their live announcement (swept in)                                                                                                                                                                                                                            | converted; the learner's own messages are not (D7)                   |
| SideNav brand mark                                                                                                                                                                                                                                                                           | not: both forms are the same                                         |
| Bridge, content plan, progress, speaking guardrail, telemetry                                                                                                                                                                                                                                | not: no Chinese content                                              |

## Verification

| Command                                           | Result                |
| ------------------------------------------------- | --------------------- |
| `npm run format:check`                            | pass                  |
| `npm run lint`                                    | 0 errors, 32 warnings |
| `npm run lint:css --workspace=@mandarin/frontend` | 0 errors, 6 warnings  |
| `npm run build`                                   | pass                  |
| `npm test`                                        | pass (changed scope)  |
| `npm run check:commit-message`                    | pass                  |

## Status

- The script badge needs the map in simplified mode too, so opening the Character Hub loads the lazy map
  in either mode (a narrow exception to D6). `Character.traditional` is no longer read for the badge.
- Phonetic components use `radical()`, as in story 49-4, so a component outside the radical list stays
  simplified.
- Not done / limitations: a suggestion button shows the traditional form while the stroke animation it
  opens stays simplified (D7). Text that compares the two forms (an etymology or a mnemonic) is converted
  like any other.
