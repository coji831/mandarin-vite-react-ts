---
purpose: "Epic 49 pack: Traditional Characters - a per-learner display preference backed by a generated, render-time script map. Scheduled by owner request 2026-12-23."
status: in-progress
last-verified: 2026-12-23
type: planning
---

# Epic 49: Traditional Characters

**Status:** in-progress

Binding text: [`docs/planning/epics/epic-49.md`](../../planning/epics/epic-49.md) (wins on conflict; this plan flips its `epic-status` to `in-progress` and changes none of its prose). Roadmap: [Epic Plan 25-49](../../planning/epics-25-49.md). Old business requirements: [superseded BR README](../../business-requirements/epic-49-traditional-characters/README.md).

Readiness: `npm run epic:ready -- 49` on 2026-12-23, before the status flip, reported `epic-status: deferred` with dependencies 35, 37 and 39 all `completed`. The owner scheduled the epic on 2026-12-23.

## Goal

A learner who needs traditional characters (Taiwan, Hong Kong, overseas communities, classical texts) can switch the displayed script. The content is not forked: a generated map is applied at render time only.

## Scope

**In:**

- A generated, lazy-loaded script map and a pure converter (49-1).
- A stored preference for registered learners and its API (49-2).
- The store, the `useHanzi` hook and the settings card (49-3).
- Wiring of reader, practice and review surfaces (49-4) and of the other character-display surfaces (49-5).

**Out (not v1 unless stated):**

- A second content corpus, per-track variants and traditional-first authoring (binding NON-GOALS).
- Populating `Character.traditional` or any DB content.
- Writing and stroke practice (trace and stroke player), which stay simplified (D7).

**Edge cases:**

- **Guest:** the choice is kept in `sessionStorage`; no preference request is sent; it is not carried into a new account.
- **Empty:** text with no Han characters, or unmapped characters, passes through unchanged. A null `scriptPreference` reads as `simplified`.
- **Error:** a failed load shows an error `Alert` with Retry; a failed save reverts the switch and shows an `Alert`; a failed map chunk leaves content simplified.
- **Loading:** simplified text shows until the map has loaded; there is no page spinner.
- **Offline:** a registered learner's switch is disabled with "Nothing was sent."; a guest's switch works if the map is cached, otherwise it takes the chunk-failure path.

## Seam contracts

None of the items below exists in the tree on 2026-12-23; each is what this epic will add.

- Script map - `apps/frontend/src/shared/script/scriptMap.generated.json` with `{chars, words, reverseChars, aliases, radicals}` plus source and licence fields - consumed by the converter (49-1).
- Converter - `apps/frontend/src/shared/script/convert.ts`: `toTraditional`, `toRadical`, `toCanonical`, `toAnswer` (pure) - consumed by the hook.
- Hook - `apps/frontend/src/shared/hooks/useHanzi.ts`: `{script, lang, text, radical, canonical, answer}`, identity functions when simplified or while the map is not loaded - consumed by 49-4 and 49-5.
- Store - `apps/frontend/src/shared/store/scriptStore.ts`. `shared/` does not import `features/`.
- Column - nullable `User.scriptPreference` (null means simplified), migration `add_user_script_preference`, with a timestamp after `20261223160000_add_carryover_weight`.
- `GET /v1/preferences/script` (served under `/api`) - `RequireAuthGuard` - `{success: true, data: {script: "simplified" | "traditional"}}`.
- `PUT /v1/preferences/script` - body `{script}` - `RequireAuthGuard` and `DenyAdminStudyWriteGuard` - same envelope; 400 `VALIDATION_ERROR` "Failed to save script preference: ...", `LOAD_ERROR`, 401 `AUTH_REQUIRED`.
- Route constant `preferencesScript` in `packages/shared-constants/src/index.js` and `index.d.ts`; request and response types in `packages/shared-types`.

## Stories

| #    | Story                                                               | Needs      | Status    | Commit |
| ---- | ------------------------------------------------------------------- | ---------- | --------- | ------ |
| 49-1 | [Script map and converter](story-49-1-script-map.md)                | —          | completed | —      |
| 49-2 | [Preference column and API](story-49-2-preference-api.md)           | —          | completed | —      |
| 49-3 | [Store, hook and settings card](story-49-3-settings-card.md)        | 49-1, 49-2 | completed | —      |
| 49-4 | [Reader, practice and review wiring](story-49-4-reader-practice.md) | 49-3       | completed | —      |
| 49-5 | [Other character-display surfaces](story-49-5-other-surfaces.md)    | 49-3       | completed | —      |

## Acceptance criteria

- [ ] A registered learner can switch script and see the change across reader, practice and review.
- [ ] A guest can switch for the session; the preference is not persisted server-side for guests (L1).
- [ ] No content or route is gated on the preference, and no quiz item requires traditional forms.

## Deferrals

- Taiwan and Hong Kong variants (one form per character only) -> not v1.
- Words outside the exception list keep ambiguous characters simplified (for example a standalone 发 or 后) -> not v1.
- Radical and phonetic grouping stays derived from simplified forms -> not v1.
- Library and browse search does not match typed traditional text -> not v1.
- Writing and stroke practice in traditional forms (D7) -> not v1.

## Launch preconditions

- **Apply the migration (OPERATING):** the deploy applies `add_user_script_preference` to the target database. The column is additive and needs no backfill.

## Verification (at close)

| Gate   | Command              | Result  |
| ------ | -------------------- | ------- |
| Tier 2 | `quality-gates` 6-20 | not run |

## Decisions

D1 to D11 and the design note come from the architect's plan for this epic, accepted on 2026-12-23 under the owner's direction "if a decision needed, use the recommendation".

- **Schedule, 2026-12-23** — the owner asked to start Epic 49. This answers the binding text's "no work starts until the owner schedules it".
- **Corrections to the binding text, 2026-12-23** (recorded here; the binding prose is left as written):
  - `Character.traditional` is at `apps/backend/prisma/schema.prisma:272`, not line 230.
  - `apps/frontend/src/pages/SettingsPage.tsx` is no longer a placeholder: it composes `SpeakingSettingsSection` and `PracticeNudgesSection` under `PageShell archetype="settings"`.
  - The "_(deferred)_" title, the front-matter `purpose` and the "keep deferred" recommended default are overtaken by the scheduling above.
- **D1, map generation (2026-12-23)** — `scripts/generate-script-map.mjs` reads `content/seed/phase1/cc-cedict-entries.json`, `content/seed/phase1/hsk-words.json` and `content/seed/phase2/chengyu.json` and writes the committed map. The database and `Character.traditional` are not populated.
- **D2, preferred form (2026-12-23)** — count the traditional character at the same position across equal-length multi-character entries, skipping "variant of" only entries. Take the top form if its share is at least 95 percent, else stay simplified. A character in no multi-character entry converts only if its non-variant single-character entries give exactly one form. Only U+4E00 to U+9FFF is converted.
- **D3, word exceptions (2026-12-23, flagged to the owner as a refinement)** — HSK words and chengyu where character conversion differs from CC-CEDICT, and CC-CEDICT gives exactly one form, are stored whole and matched longest first. The architect measured about 539 entries; 49-1 re-measures.
- **D4, not v1 (2026-12-23)** — see Deferrals.
- **D5, radicals (2026-12-23)** — a separate explicit allowlist of simplified component forms only (讠訁, 钅釒, 纟糹, 饣飠, 门門, 车車, 贝貝, 见見, 马馬, 鸟鳥, 鱼魚, 页頁, 风風, 长長, 齿齒, 龙龍, 韦韋, 麦麥, 黄黃 and like forms). Everything else is unchanged; the 气 radical stays.
- **D6, seam (2026-12-23)** — see Seam contracts. The map is loaded by dynamic import only when the script is traditional. Only painted text is converted (including `aria-label`, `title` and live regions); never ids, keys, URLs, `?char=`, `entityId`, API bodies, audio or TTS, grading or the DB.
- **D7, what stays simplified (2026-12-23)** — grading and stored attempts, audio and TTS, ids and URLs, search data, DB content, the mnemonic edit textarea, the learner's own chat messages, and writing and stroke practice (trace and stroke player). The writing-practice choice follows the design note's recommendation and overrides the architect's earlier idea to draw converted glyphs.
- **D8, typed input in traditional mode (2026-12-23)** — `IMEQuestionView` (expected: the question's character) and `ComprehensionQuestionView` (expected: `acceptedAnswers`) submit `answer(typed, expected)`: the expected answer when every typed character is that character or a traditional form of it, else `canonical(typed)`. `IMEQuestionView` displays converted labels. No backend grading change. `reverseChars` holds only characters that are never themselves simplified; the other pairs from single-character CC-CEDICT entries (著 for 着, 於 for 于) are in `aliases`, which only `answer` reads. Matching is by character, not by sense. No item requires traditional. (Revised 2026-12-23 after code review.)
- **D9, storage (2026-12-23)** — the nullable column for registered learners; guests use `sessionStorage` with no request. The client caches `{owner, script}` in `sessionStorage`; an identity change resets to simplified, then fetches. A guest choice is not carried into a new account.
- **D10, API (2026-12-23)** — new module `apps/backend/src/modules/preferences` with the routes under Seam contracts. The `PUT` joins `STUDY_WRITE_INVENTORY` in `apps/backend/tests/integration/admin-study-write-refusal.test.ts` and `apps/backend/src/shared/docs/openapi.yaml`.
- **D11, attribution (2026-12-23)** — the settings card states "Traditional forms adapted from CC-CEDICT (MDBG), CC BY-SA 4.0" with links, and `content/seed/ATTRIBUTION.md` gets a section (share-alike).
- **Composition-map drift (2026-12-23)** — the `settings` composition map in [page archetypes](../../guides/design/page-archetypes.md) says `section: Box variant="dark"`; the sibling settings sections use the card variant, and this epic follows the siblings.

## Design note (UI epics only)

Approved on recommendation, owner-delegated, 2026-12-23.

**Surface:** `/settings`, `PageShell archetype="settings"`. One new card rendered after `PracticeNudgesSection`.

**Component set** (all from `@coji831/spine-react`, imported at the call site): `Box variant="card"`, `Switch`, `Alert` (retry through `action={{label: "Retry", onClick}}`; no shared `Button`), `TextLink asChild` wrapping `<a target="_blank" rel="noopener noreferrer">` for external links and the router `Link` for internal ones.

**Card content, in order:**

- `h2` "Characters".
- "Show Chinese text in traditional characters. Pinyin and English are unchanged. Some characters with more than one traditional form stay simplified."
- `Switch` "Traditional characters", with a `role="status"` text (On, Off, Loading..., Saving...) linked by `aria-describedby`.
- Preview 爱学语言 (`lang="zh-Hans"`) to 愛學語言 (`lang="zh-Hant"`). The arrow is hidden from assistive technology; visually hidden labels "Simplified:" and "Traditional:".
- Guest only: "Saved for this session only. Create an account to save your choice." with the link on "Create an account".
- Attribution (D11), shown in every state.

**States:**

| State              | Switch                  | Other                                                                                                                                                                                                           |
| ------------------ | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Default            | Off                     | —                                                                                                                                                                                                               |
| On                 | On                      | Content converted                                                                                                                                                                                               |
| Guest              | Works                   | Guest note; no preference request                                                                                                                                                                               |
| Preference loading | Disabled, `aria-busy`   | Status "Loading..."                                                                                                                                                                                             |
| Load error         | Disabled                | Error `Alert` with Retry                                                                                                                                                                                        |
| Saving             | Optimistic, disabled    | Status "Saving..."                                                                                                                                                                                              |
| Save error         | Reverted                | `Alert`                                                                                                                                                                                                         |
| Offline registered | Disabled                | Warn `Alert` "Nothing was sent."                                                                                                                                                                                |
| Offline guest      | Works if the map cached | Otherwise the chunk-failure state                                                                                                                                                                               |
| Map loading        | `aria-busy`             | Status "Loading..."; preview shows both strings                                                                                                                                                                 |
| Map chunk failure  | Stays On and enabled    | Content simplified; warn `Alert` "Could not load traditional characters" / "Text is shown in simplified characters for now." with Retry (reloads the page; not offered offline); other pages fall back silently |

Hover, focus-visible and active styles are the spine component defaults. The card has no empty state; non-Han or unmapped text passes through unchanged.

**Elsewhere:** text conversion only.

- Character Hub: in traditional mode the glyph is traditional and the badge reads "简体: 爱"; in simplified mode the badge reads "传统: 愛". The badge is omitted when both forms are the same and reads the same source as the conversion.
- Converted Chinese-only elements get `lang="zh-Hant"`; `<html lang="en">` stays.
- Fonts: a `:lang(zh-Hant)` rule in `apps/frontend/src/styles/globals.css` overrides `--font-hanzi` to `"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif` and applies `font-family`. Check design parity.
