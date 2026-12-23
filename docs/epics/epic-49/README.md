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

| #    | Story                                                               | Needs      | Status    | Commit   |
| ---- | ------------------------------------------------------------------- | ---------- | --------- | -------- |
| 49-1 | [Script map and converter](story-49-1-script-map.md)                | —          | completed | 9d045ec1 |
| 49-2 | [Preference column and API](story-49-2-preference-api.md)           | —          | completed | d1c15ea5 |
| 49-3 | [Store, hook and settings card](story-49-3-settings-card.md)        | 49-1, 49-2 | completed | 0d244ef4 |
| 49-4 | [Reader, practice and review wiring](story-49-4-reader-practice.md) | 49-3       | completed | cc1df0bd |
| 49-5 | [Other character-display surfaces](story-49-5-other-surfaces.md)    | 49-3       | completed | dc538f77 |

## Acceptance criteria

- [x] A registered learner can switch script and see the change across reader, practice and review.
- [x] A guest can switch for the session; the preference is not persisted server-side for guests (L1).
- [x] No content or route is gated on the preference, and no quiz item requires traditional forms.

## Deferrals

- Taiwan and Hong Kong variants (one form per character only) -> not v1.
- Words outside the exception list keep ambiguous characters simplified (for example a standalone 发 or 后) -> not v1.
- Radical and phonetic grouping stays derived from simplified forms -> not v1.
- Library and browse search does not match typed traditional text -> not v1.
- Writing and stroke practice in traditional forms (D7) -> not v1.

## Launch preconditions

- **Apply the migration (OPERATING):** the deploy applies `add_user_script_preference` to the target database. The column is additive and needs no backfill.

## Verification (at close)

Close evidence recorded 2026-12-23. **The epic stays `in-progress`: every acceptance criterion is ticked, and completion awaits the owner's acknowledgement.** No `Owner-ack` line is written, and `docs/planning/epics/epic-49.md` and the roadmap are not changed.

Gates ran at `38620010`. Gate 11 was not passed there: `npm run design-audit` reported 280 errors against 277 on `main` (`cad3bd80`). The three new errors were fixed in `705c6e57`, and the gates that commit could affect were run again at `705c6e57`. Raw logs are in `logs/epic49-close/` (git-ignored).

| Gate | Command or check                                                                              | Run at       | Result                                                                |
| ---- | --------------------------------------------------------------------------------------------- | ------------ | --------------------------------------------------------------------- |
| 1    | `npm run format:check`                                                                        | `705c6e57`   | pass                                                                  |
| 2    | `npm run lint`                                                                                | `705c6e57`   | pass, 0 errors, 32 warnings                                           |
| 3    | `npm run lint:css --workspace=@mandarin/frontend`                                             | `705c6e57`   | pass, 0 errors, 6 warnings                                            |
| 4    | `npm run build`                                                                               | `705c6e57`   | pass                                                                  |
| 5    | `npm test`                                                                                    | `38620010`   | pass (changed scope)                                                  |
| 6    | `npm run test:full`                                                                           | `705c6e57`   | pass: 355 files / 3639 tests; 299 / 2350; 1 / 16                      |
| 7    | `test-storybook`, `check:registry-stories`, `check:module-boundaries`, `check:page-inventory` | `705c6e57`   | pass: 65 story files / 290 tests                                      |
| 8    | `npm run design:lint`                                                                         | `38620010`   | pass                                                                  |
| 9    | `npm run design-audit:foundation` (parked gate)                                               | `705c6e57`   | pass, 0 page-anatomy findings                                         |
| 10   | `npm run typecheck --workspace=@mandarin/backend`                                             | `38620010`   | pass                                                                  |
| 11   | Frontend audit (`frontend-audit` skill)                                                       | `705c6e57`   | PASS, 0 blocking, 2 low findings, 2026-12-23                          |
| 12   | Backend audit (`backend-audit` skill)                                                         | `38620010`   | PASS, 0 blocking, 0 findings, 2026-12-23                              |
| 13   | `check:system-map`, `check:doc-links`, truth-check                                            | close commit | pass: 127 unresolved links, all pinned in the baseline                |
| 14   | `npm run check:design-parity`                                                                 | `705c6e57`   | pass                                                                  |
| 15   | `npm run check:spine-parity`                                                                  | `38620010`   | pass                                                                  |
| 16   | `npm run check:class-catalog`                                                                 | `705c6e57`   | pass                                                                  |
| 17   | `npm run check:load`                                                                          | `38620010`   | pass                                                                  |
| 18   | `npm run check:solar-parity`                                                                  | `38620010`   | pass                                                                  |
| 19   | the three `validate:*-content` commands                                                       | `38620010`   | pass                                                                  |
| 20   | `npm run check:closure`                                                                       | `705c6e57`   | pass                                                                  |
| 21   | `npm run check:commit-message`                                                                | `705c6e57`   | pass                                                                  |
| 22   | `npm run test:parity`                                                                         | `38620010`   | pass                                                                  |
| —    | `npm run test:integration` (in `apps/backend`)                                                | `38620010`   | pass: 54 files passed, 9 skipped; 518 tests passed, 24 skipped        |
| —    | `npm run design-audit` (full, a baseline comparison)                                          | `705c6e57`   | exit 1: 277 errors, 411 warnings; `main` has 277 errors, 409 warnings |
| —    | `npm run epic:close`                                                                          | `38620010`   | exit 1: 11 findings, all on epics 38 to 48, none on 49                |

**Gate 11 scope.** Machine gates, a read of the new store, hooks, card and service, and a filtered pass over the converted surfaces for literal values, component state and `apiClient` use. Story accessibility checks ran in Storybook. No live browser walk was made at the close, and the 12 fundamentals were not scored surface by surface. The two low findings are design-audit warnings in `ScriptPreferenceCardView.tsx`, left as they are: a uniform `gap-sm` rhythm, and no `tracking-tight` on the `font-2xl` hanzi preview.

**Gate 12 scope.** The `preferences` module, the migration, the route constant, the shared types and the module registration. Test files were not line-audited.

### Acceptance evidence

| AC                                                                | Evidence                                                                                                               | Limitation                                                                                                   |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Registered learner sees the change in reader, practice and review | Surface tables in stories 49-4 and 49-5; surface, card, controller, service and repository tests                       | The registered path was not tested end to end: the card was checked against MSW and the API by backend tests |
| Guest switches for the session, nothing persisted server-side     | `ScriptPreferenceCard.test.tsx` (no request); the routes answer 401 to a guest; story 49-3 dev-server check as a guest | —                                                                                                            |
| No content or route gated, no item requires traditional           | No router or guard reads the preference; D8 (typed simplified input is graded as before)                               | —                                                                                                            |

### Review history

- Code review **rejected** the branch on D8 (traditional-alias grading of typed answers); fixed in `55c5e660`.
- Re-review **approved** with 2 low findings; fixed in `38620010`, which was not re-reviewed.
- The close run found 3 new design-audit errors, caused by the new `.text-underline` utility; fixed in `705c6e57`, which was not code-reviewed.

### Records and open items

- **Development database (story 49-2).** `db:migrate:deploy` applied `add_user_script_preference` together with 5 pending Epic 48 migrations. `prisma migrate dev` asks for a reset because `20261220130000_add_path_transition_bridge` and `20261222120000_add_exam_attempt` were modified after they were applied. No reset was done, and the cause is unknown.
- **Exception to D6.** The Character Hub loads the script map in either mode, for its badge.
- **Retry after a failed map download** was checked in Chromium only, as a guest.
- **Completion** awaits the owner's acknowledgement. It is then recorded as an `Owner-ack` line in the commit that flips `epic-status`.

### Surface table (re-opened at close)

| Surface                                               | Outcome                                                                                                                                                    |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                                | Updated: module list (34, measured), `scriptStore` in the shared stores, script display bullet                                                             |
| `README.md` (root)                                    | Verified current: no endpoint or count claim about this feature. No edit                                                                                   |
| `apps/frontend/README.md`                             | Updated: Script Preference section                                                                                                                         |
| `apps/backend/README.md`                              | Updated: `GET` and `PUT /v1/preferences/script` rows                                                                                                       |
| `apps/frontend/src/features/README.md`                | Updated: `script-preference` row; 11 of 29 features have a design doc (measured)                                                                           |
| `docs/knowledge-base/`                                | New article [Retrying a Failed Dynamic Import](../../knowledge-base/frontend/failed-dynamic-import-retry.md), indexed                                      |
| `docs/guides/`                                        | `css-class-catalog.md` and `spine-usage.md` were updated by the stories; `check:class-catalog` passes. No edit                                             |
| Feature and module design docs                        | `script-preference` and `shared/script` docs verified; map counts re-measured (2446 characters, 602 words, 3402 reverse, 38 aliases, 25 radicals). No edit |
| Epic and story docs                                   | Story commits filled, AC ticked, this record written                                                                                                       |
| `docs/coverage.md` and the generated `docs/README.md` | Regenerated with `npm run generate:system-map`; `check:system-map` passes                                                                                  |
| `.claude/rules/`                                      | No rule changed                                                                                                                                            |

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
