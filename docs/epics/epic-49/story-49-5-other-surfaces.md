---
purpose: "Story 49-5 - wire the script preference into the other character-display surfaces"
status: planned
last-verified: 2026-12-23
type: story
---

# Story 49-5: Other character-display surfaces

**Status:** planned

## Requirement

**As a** learner, **I want** hubs, browse and learn surfaces to show my chosen script, **so that** the app is consistent.

Owner of the work: frontend-engineer. Needs 49-3. Decisions D5 to D7 apply.

### Acceptance criteria

- [ ] Switching the script changes the text on the listed surfaces; simplified mode is unchanged.
- [ ] Radical content uses `radical()`; the Character Hub badge follows the design note.
- [ ] The animation search input accepts traditional text through `canonical()`.
- [ ] Writing practice and the stroke player stay simplified.
- [ ] The features are swept for missed Han text and a surface table is recorded for `epic-close`.

### Rules

Surfaces (under `apps/frontend/src/features/` unless marked; `.tsx` names):

- `character-hub`: HubIdentityCard, HubRadicalSection, HubCommonWords, HubMnemonicSection. `word-hub`: WordHub, ConstituentCharacterChips, MeasureWordSection. `lexical-hub`: HubSheet.
- Shared: MnemonicCard layouts, ContentBrowser ContentCard (`radical()` for radical content).
- `radicals`: BranchNode, CharacterListNode, ExampleCharCell, PhoneticFamilyNode, RadicalCard, RadicalChipPicker, RadicalDetailContent, TreeRootNode, Phase3TreeView. `pages/learn/radicals`: RadicalsPage.
- `phonetic-clusters`: ClusterCard. `grammar`: GrammarCard, GrammarHub. `chengyu`: ChengyuCard, ChengyuHub.
- `foundations`: PictographGallery, PictographMatchGame, SuggestionPanel, CharacterSearchBar, BlueprintStepBody, DetailPanel (also check CombinationDisplay, ToneCell, SlidingPinyinGrid), BasicStrokesGrid, StrokeRulesList, StrokeReferenceContent (display text only), SandhiDrill, ToneChangeRules, TonePairDrills.
- `goal-router`: GoalRouterPreviewStep. `made-for-you`: MadeForYouPanel. `explain`: ExplainSlotView. `assistant`: TurnBubble (assistant role only). `dashboard`: DashboardSections, RecommendationStrip.

The lists come from a pattern search and are a floor, not the limit of the sweep.

## Verification

| Command         | Result  |
| --------------- | ------- |
| `npm test`      | not run |
| `npm run build` | not run |

## Status

- Commits: none yet
- Not done / limitations: none recorded
