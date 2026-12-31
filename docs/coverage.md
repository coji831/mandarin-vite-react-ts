

<!-- coverage:generated -->
<!-- generated 2026-12-31 by scripts/generate-system-map.mjs — DO NOT EDIT; run `npm run generate:system-map` -->

# Coverage Ledger (generated)

Answers *“is everything documented?”* across the whole system. Rows are derived from the filesystem + leaf front-matter + machine-check catalogs — never hand-synced. Active-only score (retired/doc-only/n/a excluded). See `docs/README.md` for the aggregate map rows.

## Scoreboard

| Area | Documented | Partial | Undocumented | Active | Total |
| --- | --- | --- | --- | --- | --- |
| A1 Frontend Features | 8 | 4 | 23 | 35 | 35 |
| A2 Frontend Pages | 37 | 0 | 0 | 37 | 37 |
| A3 Frontend Shared | 1 | 1 | 11 | 13 | 13 |
| A4 Backend Modules | 24 | 13 | 1 | 38 | 38 |
| A5 Backend Shared / Infra | 8 | 0 | 0 | 8 | 8 |
| A6 Packages | 0 | 0 | 4 | 4 | 4 |
| A7 Content / Data | 0 | 9 | 0 | 9 | 9 |
| A8 Infra | 2 | 0 | 0 | 2 | 3 |
| A9 Tooling / Scripts | 0 | 2 | 0 | 2 | 2 |
| A10 Agentic / Dev-Flow | 36 | 7 | 0 | 43 | 43 |


<a id="a1"></a>

## A1 — Frontend Features (35)  ·  score 8/35 documented · 4 partial · 23 undocumented

| Unit | Code | Doc | Status | Debt | Gate |
| --- | --- | --- | --- | --- | --- |
| assistant | ✅ | — | **undocumented** | **write features/assistant/docs/design.md** | module-boundaries |
| audio-first | ✅ | — | **undocumented** | **write features/audio-first/docs/design.md** | module-boundaries |
| auth | ✅ | apps/frontend/src/features/auth/docs/design.md | **partial** ⚠️ review (last-verified 2026-07-20 > 6 weeks) | — | module-boundaries |
| bridge | ✅ | — | **undocumented** | **write features/bridge/docs/design.md** | module-boundaries |
| character-hub | ✅ | apps/frontend/src/features/character-hub/docs/design.md | **partial** ⚠️ review (last-verified 2026-07-22 > 6 weeks) | — | module-boundaries |
| chengyu | ✅ | — | **undocumented** | **write features/chengyu/docs/design.md** | module-boundaries |
| content-plan | ✅ | — | **undocumented** | **write features/content-plan/docs/design.md** | module-boundaries |
| dashboard | ✅ | apps/frontend/src/features/dashboard/docs/design.md | documented | — | module-boundaries |
| exam-prep | ✅ | — | **undocumented** | **write features/exam-prep/docs/design.md** | module-boundaries |
| explain | ✅ | — | **undocumented** | **write features/explain/docs/design.md** | module-boundaries |
| first-visit | ✅ | apps/frontend/src/features/first-visit/docs/design.md | documented | — | module-boundaries |
| focus | ✅ | — | **undocumented** | **write features/focus/docs/design.md** | module-boundaries |
| foundations | ✅ | apps/frontend/src/features/foundations/docs/design.md | **partial** ⚠️ review (last-verified 2026-10-30 > 6 weeks) | — | module-boundaries |
| goal-router | ✅ | apps/frontend/src/features/goal-router/docs/design.md | documented | — | module-boundaries |
| grammar | ✅ | — | **undocumented** | **write features/grammar/docs/design.md** | module-boundaries |
| hsk | ✅ | — | **undocumented** | **write features/hsk/docs/design.md** | module-boundaries |
| lexical-hub | ✅ | — | **undocumented** | **write features/lexical-hub/docs/design.md** | module-boundaries |
| library | ✅ | — | **undocumented** | **write features/library/docs/design.md** | module-boundaries |
| made-for-you | ✅ | — | **undocumented** | **write features/made-for-you/docs/design.md** | module-boundaries |
| phonetic-clusters | ✅ | — | **undocumented** | **write features/phonetic-clusters/docs/design.md** | module-boundaries |
| progress | ✅ | — | **undocumented** | **write features/progress/docs/design.md** | module-boundaries |
| quick-test | ✅ | — | **undocumented** | **write features/quick-test/docs/design.md** | module-boundaries |
| quiz | ✅ | apps/frontend/src/features/quiz/docs/design.md | documented | — | module-boundaries |
| radicals | ✅ | apps/frontend/src/features/radicals/docs/design.md | **partial** ⚠️ review (last-verified 2026-07-08 > 6 weeks) | — | module-boundaries |
| readers | ✅ | apps/frontend/src/features/readers/docs/design.md | documented | — | module-boundaries |
| review | ✅ | apps/frontend/src/features/review/docs/design.md | documented | — | module-boundaries |
| script-preference | ✅ | apps/frontend/src/features/script-preference/docs/design.md | documented | — | module-boundaries |
| session | ✅ | — | **undocumented** | **write features/session/docs/design.md** | module-boundaries |
| speaking | ✅ | — | **undocumented** | **write features/speaking/docs/design.md** | module-boundaries |
| speaking-guardrail | ✅ | — | **undocumented** | **write features/speaking-guardrail/docs/design.md** | module-boundaries |
| telemetry | ✅ | apps/frontend/src/features/telemetry/docs/design.md | documented | — | module-boundaries |
| today | ✅ | — | **undocumented** | **write features/today/docs/design.md** | module-boundaries |
| tone-gate | ✅ | — | **undocumented** | **write features/tone-gate/docs/design.md** | module-boundaries |
| word-hub | ✅ | — | **undocumented** | **write features/word-hub/docs/design.md** | module-boundaries |
| writing-practice | ✅ | — | **undocumented** | **write features/writing-practice/docs/design.md** | module-boundaries |

<a id="a2"></a>

## A2 — Frontend Pages (37)  ·  score 37/37 documented · 0 partial · 0 undocumented

| Unit | Code | Doc | Status | Debt | Gate |
| --- | --- | --- | --- | --- | --- |
| / | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /library | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /read | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /read/:passageId | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /read/typing | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /library/radicals | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /library/grammar | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /library/idioms | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /session?type=&filter= | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /session | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /test/quiz | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /progress/exams | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /progress | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /auth/login | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /auth/register | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /settings | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /profile | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /library/foundations | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /library/foundations/reference | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /start | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /hsk/bridge | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /start/tone | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /assistant | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /hsk | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /hsk/grammar | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /test/mock | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /test/mock/question | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /test/results | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /hsk/quick-test | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /hsk/quick-test/question | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /hsk/quick-test/result | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /admin/telemetry | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /speak | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /speak/prompt | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /write | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /library/sounds | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| * | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |

<a id="a3"></a>

## A3 — Frontend Shared (13)  ·  score 1/13 documented · 1 partial · 11 undocumented

| Unit | Code | Doc | Status | Debt | Gate |
| --- | --- | --- | --- | --- | --- |
| api | ✅ | — | **undocumented** | **write doc for api** | design-audit |
| audio | ✅ | — | **undocumented** | **write doc for audio** | design-audit |
| components | ✅ | apps/frontend/src/shared/components/README.md | **partial** ⚠️ review (last-verified 2026-08-18 > 6 weeks) | — | registry-stories + design-audit |
| config | ✅ | — | **undocumented** | **write doc for config** | design-audit |
| constants | ✅ | — | **undocumented** | **write doc for constants** | design-audit |
| errors | ✅ | — | **undocumented** | **write doc for errors** | design-audit |
| hooks | ✅ | — | **undocumented** | **write doc for hooks** | design-audit |
| hub-entry | ✅ | — | **undocumented** | **write doc for hub-entry** | design-audit |
| layouts | ✅ | — | **undocumented** | **write doc for layouts** | design-audit |
| script | ✅ | apps/frontend/src/shared/script/README.md | documented | — | design-audit |
| services | ✅ | — | **undocumented** | **write doc for services** | design-audit |
| store | ✅ | — | **undocumented** | **write doc for store** | design-audit |
| types | ✅ | — | **undocumented** | **write doc for types** | design-audit |

<a id="a4"></a>

## A4 — Backend Modules (38)  ·  score 24/38 documented · 13 partial · 1 undocumented

| Unit | Code | Doc | Status | Debt | Gate |
| --- | --- | --- | --- | --- | --- |
| activity | ✅ | apps/backend/docs/design.md | **partial** ⚠️ design.md line + epic docs; no API spec (per-domain or shared openapi.yaml) | — | module-boundaries |
| ai | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| assistant | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| audio | ✅ | apps/backend/docs/api/tts.md | documented | — | module-boundaries |
| audit | ✅ | apps/backend/docs/design.md | **partial** ⚠️ design.md line + epic docs; no API spec (per-domain or shared openapi.yaml) | — | module-boundaries |
| auth | ✅ | apps/backend/docs/api/auth.md | documented | — | module-boundaries |
| bridge | ✅ | apps/backend/docs/design.md | **partial** ⚠️ design.md line + epic docs; no API spec (per-domain or shared openapi.yaml) | — | module-boundaries |
| carryover-weight | ✅ | apps/backend/docs/design.md | **partial** ⚠️ design.md line + epic docs; no API spec (per-domain or shared openapi.yaml) | — | module-boundaries |
| characters | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| chengyu | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| curriculum-hsk-admin | ✅ | apps/backend/docs/design.md | **partial** ⚠️ design.md line + epic docs; no API spec (per-domain or shared openapi.yaml) | — | module-boundaries |
| exam-prep | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| foundations | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| goal-router | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| grammar | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| health | ✅ | apps/backend/docs/api/health.md | documented | — | module-boundaries |
| hsk-goal | ✅ | apps/backend/docs/design.md | **partial** ⚠️ design.md line + epic docs; no API spec (per-domain or shared openapi.yaml) | — | module-boundaries |
| mnemonics | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| observability | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| phonetic-clusters | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| pivot | ✅ | apps/backend/docs/design.md | **partial** ⚠️ design.md line + epic docs; no API spec (per-domain or shared openapi.yaml) | — | module-boundaries |
| preferences | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| progress | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| progression | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| quick-test | ✅ | apps/backend/docs/design.md | **partial** ⚠️ design.md line + epic docs; no API spec (per-domain or shared openapi.yaml) | — | module-boundaries |
| quiz | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| radicals | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| readers | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| release-flags | ✅ | apps/backend/docs/design.md | **partial** ⚠️ design.md line + epic docs; no API spec (per-domain or shared openapi.yaml) | — | module-boundaries |
| retrieval | ✅ | apps/backend/docs/design.md | **partial** ⚠️ design.md line + epic docs; no API spec (per-domain or shared openapi.yaml) | — | module-boundaries |
| review | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| session-run | ✅ | — | **undocumented** | **write design.md row + api spec for session-run** | module-boundaries |
| speaking-guardrail | ✅ | apps/backend/docs/design.md | **partial** ⚠️ design.md line + epic docs; no API spec (per-domain or shared openapi.yaml) | — | module-boundaries |
| speech-scoring | ✅ | apps/backend/docs/design.md | **partial** ⚠️ design.md line + epic docs; no API spec (per-domain or shared openapi.yaml) | — | module-boundaries |
| study | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| telemetry | ✅ | apps/backend/docs/design.md | **partial** ⚠️ design.md line + epic docs; no API spec (per-domain or shared openapi.yaml) | — | module-boundaries |
| tone-gate | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| words | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |

<a id="a5"></a>

## A5 — Backend Shared / Infra (8)  ·  score 8/8 documented · 0 partial · 0 undocumented

| Unit | Code | Doc | Status | Debt | Gate |
| --- | --- | --- | --- | --- | --- |
| app | ✅ | apps/backend/docs/design.md | documented | — | module-boundaries |
| shared/config | ✅ | apps/backend/docs/design.md | documented | — | module-boundaries |
| shared/docs | ✅ | apps/backend/docs/design.md | documented | — | module-boundaries |
| shared/errors | ✅ | apps/backend/docs/design.md | documented | — | module-boundaries |
| shared/infrastructure | ✅ | apps/backend/docs/design.md | documented | — | module-boundaries |
| shared/middleware | ✅ | apps/backend/docs/design.md | documented | — | module-boundaries |
| shared/types | ✅ | apps/backend/docs/design.md | documented | — | module-boundaries |
| shared/utils | ✅ | apps/backend/docs/design.md | documented | — | module-boundaries |

<a id="a6"></a>

## A6 — Packages (4)  ·  score 0/4 documented · 0 partial · 4 undocumented

| Unit | Code | Doc | Status | Debt | Gate |
| --- | --- | --- | --- | --- | --- |
| shared-constants | ✅ | — | **undocumented** | **write packages/shared-constants/README.md** | typecheck/build |
| shared-types | ✅ | — | **undocumented** | **write packages/shared-types/README.md** | typecheck/build |
| shared-utils | ✅ | — | **undocumented** | **write packages/shared-utils/README.md** | typecheck/build |
| srs-core | ✅ | — | **undocumented** | **write packages/srs-core/README.md** | typecheck/build |

<a id="a7"></a>

## A7 — Content / Data (9)  ·  score 0/9 documented · 9 partial · 0 undocumented

| Unit | Code | Doc | Status | Debt | Gate |
| --- | --- | --- | --- | --- | --- |
| characters | ✅ | docs/guides/data/seed-pipeline.md | **partial** ⚠️ pipeline documented in seed-pipeline.md; per-type schema/authoring not | — | validate:* |
| pinyin | ✅ | docs/guides/data/seed-pipeline.md | **partial** ⚠️ pipeline documented in seed-pipeline.md; per-type schema/authoring not | — | validate:* |
| radicals | ✅ | docs/guides/data/seed-pipeline.md | **partial** ⚠️ pipeline documented in seed-pipeline.md; per-type schema/authoring not | — | validate:* |
| references | ✅ | docs/guides/data/seed-pipeline.md | **partial** ⚠️ pipeline documented in seed-pipeline.md; per-type schema/authoring not | — | validate:* |
| seed | ✅ | docs/guides/data/seed-pipeline.md | **partial** ⚠️ pipeline documented in seed-pipeline.md; per-type schema/authoring not | — | validate:* |
| strokes | ✅ | docs/guides/data/seed-pipeline.md | **partial** ⚠️ pipeline documented in seed-pipeline.md; per-type schema/authoring not | — | validate:* |
| tones | ✅ | docs/guides/data/seed-pipeline.md | **partial** ⚠️ pipeline documented in seed-pipeline.md; per-type schema/authoring not | — | validate:* |
| words | ✅ | docs/guides/data/seed-pipeline.md | **partial** ⚠️ pipeline documented in seed-pipeline.md; per-type schema/authoring not | — | validate:* |
| manifest.json | ✅ | docs/guides/data/seed-pipeline.md | **partial** ⚠️ authoring inventory; no dedicated doc | — | validate:* |

<a id="a8"></a>

## A8 — Infra (3)  ·  score 2/2 documented · 0 partial · 0 undocumented

| Unit | Code | Doc | Status | Debt | Gate |
| --- | --- | --- | --- | --- | --- |
| .github/workflows/ | ✅ | docs/guides/operations/infrastructure.md | documented | — | — |
| vercel.json | ✅ | — | n/a (config — self-evident) | — | — |
| backend/DATABASE.md (redirect) | — | docs/guides/setup/database.md | documented (redirect → guides/setup/database.md) | — | — |

<a id="a9"></a>

## A9 — Tooling / Scripts (2)  ·  score 0/2 documented · 2 partial · 0 undocumented

| Unit | Code | Doc | Status | Debt | Gate |
| --- | --- | --- | --- | --- | --- |
| scripts/ | ✅ | gate tables (quality-gates skills) | **partial** ⚠️ gate table documents intent; scripts self-documenting | — | check:* / validate:* |
| tools/ | ✅ | — | **partial** ⚠️ design-audit self-documenting | — | design-audit |

<a id="a10"></a>

## A10 — Agentic / Dev-Flow (43)  ·  score 36/43 documented · 7 partial · 0 undocumented

| Unit | Code | Doc | Status | Debt | Gate |
| --- | --- | --- | --- | --- | --- |
| **Agentic layer (instructions 16 + agents 9 + skills 8)** | ✅ | .claude/rules/agent-instructions.md | **documented** layer-level: `**Last updated:** 2026-12-22` | — | check:system-map |
| instructions/a11y-floor | ✅ | .claude/rules/a11y-floor.md | documented | — | check:system-map |
| instructions/backend-error-messages | ✅ | .claude/rules/backend-error-messages.md | documented | — | check:system-map |
| instructions/documentation-standards | ✅ | .claude/rules/documentation-standards.md | documented | — | check:system-map |
| instructions/frontend-api-client | ✅ | .claude/rules/frontend-api-client.md | documented | — | check:system-map |
| instructions/frontend-component-architecture | ✅ | .claude/rules/frontend-component-architecture.md | documented | — | check:system-map |
| instructions/frontend-css-styling | ✅ | .claude/rules/frontend-css-styling.md | documented | — | check:system-map |
| instructions/frontend-input-handling | ✅ | .claude/rules/frontend-input-handling.md | documented | — | check:system-map |
| instructions/prisma-schema-changes | ✅ | .claude/rules/prisma-schema-changes.md | documented | — | check:system-map |
| instructions/quiz-architecture | ✅ | .claude/rules/quiz-architecture.md | documented | — | check:system-map |
| instructions/quiz-grading-normalization | ✅ | .claude/rules/quiz-grading-normalization.md | documented | — | check:system-map |
| instructions/react-external-libs | ✅ | .claude/rules/react-external-libs.md | documented | — | check:system-map |
| instructions/storybook-production-alignment | ✅ | .claude/rules/storybook-production-alignment.md | documented | — | check:system-map |
| instructions/testing-standards | ✅ | .claude/rules/testing-standards.md | documented | — | check:system-map |
| instructions/theme-delta | ✅ | .claude/rules/theme-delta.md | documented | — | check:system-map |
| instructions/ui-composition | ✅ | .claude/rules/ui-composition.md | documented | — | check:system-map |
| instructions/uiux-design-protocol | ✅ | .claude/rules/uiux-design-protocol.md | documented | — | check:system-map |
| agents/architect | ✅ | .claude/agents/architect.md | documented | — | check:system-map |
| agents/backend-engineer | ✅ | .claude/agents/backend-engineer.md | documented | — | check:system-map |
| agents/code-reviewer | ✅ | .claude/agents/code-reviewer.md | documented | — | check:system-map |
| agents/docs-writer | ✅ | .claude/agents/docs-writer.md | documented | — | check:system-map |
| agents/frontend-engineer | ✅ | .claude/agents/frontend-engineer.md | documented | — | check:system-map |
| agents/governor-v5 | ✅ | .claude/agents/governor-v5.md | documented | — | check:system-map |
| agents/hermes | ✅ | .claude/agents/hermes.md | documented | — | check:system-map |
| agents/investigator | ✅ | .claude/agents/investigator.md | documented | — | check:system-map |
| agents/uiux-designer | ✅ | .claude/agents/uiux-designer.md | documented | — | check:system-map |
| skills/add-a-gate | ✅ | .claude/skills/add-a-gate/SKILL.md | documented | — | check:system-map |
| skills/backend-audit | ✅ | .claude/skills/backend-audit/SKILL.md | documented | — | check:system-map |
| skills/epic-build | ✅ | .claude/skills/epic-build/SKILL.md | documented | — | check:system-map |
| skills/epic-close | ✅ | .claude/skills/epic-close/SKILL.md | documented | — | check:system-map |
| skills/epic-plan | ✅ | .claude/skills/epic-plan/SKILL.md | documented | — | check:system-map |
| skills/frontend-audit | ✅ | .claude/skills/frontend-audit/SKILL.md | documented | — | check:system-map |
| skills/quality-gates | ✅ | .claude/skills/quality-gates/SKILL.md | documented | — | check:system-map |
| skills/ship-pr | ✅ | .claude/skills/ship-pr/SKILL.md | documented | — | check:system-map |
| conventions/api-client | ✅ | docs/guides/conventions/api-client.md | **partial** ⚠️ review (last-verified 2026-08-07 > 6 weeks) | — | check:system-map |
| conventions/backend | ✅ | docs/guides/conventions/backend.md | **partial** ⚠️ review (last-verified 2026-09-03 > 6 weeks) | — | check:system-map |
| conventions/data-import-scripts | ✅ | docs/guides/conventions/data-import-scripts.md | **partial** ⚠️ review (last-verified 2026-07-24 > 6 weeks) | — | check:system-map |
| conventions/frontend | ✅ | docs/guides/conventions/frontend.md | documented | — | check:system-map |
| conventions/git | ✅ | docs/guides/conventions/git.md | documented | — | check:system-map |
| conventions/naming-standards | ✅ | docs/guides/conventions/naming-standards.md | **partial** ⚠️ review (last-verified 2026-06-08 > 6 weeks) | — | check:system-map |
| conventions/security | ✅ | docs/guides/conventions/security.md | **partial** ⚠️ review (last-verified 2026-06-07 > 6 weeks) | — | check:system-map |
| conventions/state-management | ✅ | docs/guides/conventions/state-management.md | **partial** ⚠️ review (last-verified 2026-06-03 > 6 weeks) | — | check:system-map |
| agent-instructions.md | ✅ | .claude/rules/agent-instructions.md | documented | — | check:system-map |
| dev-flow-visualization.html | ✅ | docs/guides/dev-flow-visualization.html | **partial** ⚠️ review (last-verified 2026-08-18 > 6 weeks) | — | check:system-map |

## Doc-Debt Queue

Priority: (1) shipped + `undocumented` → (2) `partial` with declared gaps → (3) `doc-only` (planned, informational). Each row may read `target:`/`debt-owner:` from the leaf's front-matter; otherwise the default target/owner below.

| # | Unit | Area | Doc | Debt | Owner |
| --- | --- | --- | --- | --- | --- |
| 1 | assistant | A1 | — | **write features/assistant/docs/design.md** | — |
| 2 | audio-first | A1 | — | **write features/audio-first/docs/design.md** | — |
| 3 | bridge | A1 | — | **write features/bridge/docs/design.md** | — |
| 4 | chengyu | A1 | — | **write features/chengyu/docs/design.md** | — |
| 5 | content-plan | A1 | — | **write features/content-plan/docs/design.md** | — |
| 6 | exam-prep | A1 | — | **write features/exam-prep/docs/design.md** | — |
| 7 | explain | A1 | — | **write features/explain/docs/design.md** | — |
| 8 | focus | A1 | — | **write features/focus/docs/design.md** | — |
| 9 | grammar | A1 | — | **write features/grammar/docs/design.md** | — |
| 10 | hsk | A1 | — | **write features/hsk/docs/design.md** | — |
| 11 | lexical-hub | A1 | — | **write features/lexical-hub/docs/design.md** | — |
| 12 | library | A1 | — | **write features/library/docs/design.md** | — |
| 13 | made-for-you | A1 | — | **write features/made-for-you/docs/design.md** | — |
| 14 | phonetic-clusters | A1 | — | **write features/phonetic-clusters/docs/design.md** | — |
| 15 | progress | A1 | — | **write features/progress/docs/design.md** | — |
| 16 | quick-test | A1 | — | **write features/quick-test/docs/design.md** | — |
| 17 | session | A1 | — | **write features/session/docs/design.md** | — |
| 18 | speaking | A1 | — | **write features/speaking/docs/design.md** | — |
| 19 | speaking-guardrail | A1 | — | **write features/speaking-guardrail/docs/design.md** | — |
| 20 | today | A1 | — | **write features/today/docs/design.md** | — |
| 21 | tone-gate | A1 | — | **write features/tone-gate/docs/design.md** | — |
| 22 | word-hub | A1 | — | **write features/word-hub/docs/design.md** | — |
| 23 | writing-practice | A1 | — | **write features/writing-practice/docs/design.md** | — |
| 24 | api | A3 | — | **write doc for api** | — |
| 25 | audio | A3 | — | **write doc for audio** | — |
| 26 | config | A3 | — | **write doc for config** | — |
| 27 | constants | A3 | — | **write doc for constants** | — |
| 28 | errors | A3 | — | **write doc for errors** | — |
| 29 | hooks | A3 | — | **write doc for hooks** | — |
| 30 | hub-entry | A3 | — | **write doc for hub-entry** | — |
| 31 | layouts | A3 | — | **write doc for layouts** | — |
| 32 | services | A3 | — | **write doc for services** | — |
| 33 | store | A3 | — | **write doc for store** | — |
| 34 | types | A3 | — | **write doc for types** | — |
| 35 | session-run | A4 | — | **write design.md row + api spec for session-run** | — |
| 36 | shared-constants | A6 | — | **write packages/shared-constants/README.md** | — |
| 37 | shared-types | A6 | — | **write packages/shared-types/README.md** | — |
| 38 | shared-utils | A6 | — | **write packages/shared-utils/README.md** | — |
| 39 | srs-core | A6 | — | **write packages/srs-core/README.md** | — |
| 40 | auth | A1 | apps/frontend/src/features/auth/docs/design.md | — | — |
| 41 | character-hub | A1 | apps/frontend/src/features/character-hub/docs/design.md | — | — |
| 42 | foundations | A1 | apps/frontend/src/features/foundations/docs/design.md | — | — |
| 43 | radicals | A1 | apps/frontend/src/features/radicals/docs/design.md | — | — |
| 44 | components | A3 | apps/frontend/src/shared/components/README.md | — | — |
| 45 | activity | A4 | apps/backend/docs/design.md | — | — |
| 46 | audit | A4 | apps/backend/docs/design.md | — | — |
| 47 | bridge | A4 | apps/backend/docs/design.md | — | — |
| 48 | carryover-weight | A4 | apps/backend/docs/design.md | — | — |
| 49 | curriculum-hsk-admin | A4 | apps/backend/docs/design.md | — | — |
| 50 | hsk-goal | A4 | apps/backend/docs/design.md | — | — |
| 51 | pivot | A4 | apps/backend/docs/design.md | — | — |
| 52 | quick-test | A4 | apps/backend/docs/design.md | — | — |
| 53 | release-flags | A4 | apps/backend/docs/design.md | — | — |
| 54 | retrieval | A4 | apps/backend/docs/design.md | — | — |
| 55 | speaking-guardrail | A4 | apps/backend/docs/design.md | — | — |
| 56 | speech-scoring | A4 | apps/backend/docs/design.md | — | — |
| 57 | telemetry | A4 | apps/backend/docs/design.md | — | — |
| 58 | characters | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 59 | pinyin | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 60 | radicals | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 61 | references | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 62 | seed | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 63 | strokes | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 64 | tones | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 65 | words | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 66 | manifest.json | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 67 | scripts/ | A9 | gate tables (quality-gates skills) | — | — |
| 68 | tools/ | A9 | — | — | — |
| 69 | conventions/api-client | A10 | docs/guides/conventions/api-client.md | — | — |
| 70 | conventions/backend | A10 | docs/guides/conventions/backend.md | — | — |
| 71 | conventions/data-import-scripts | A10 | docs/guides/conventions/data-import-scripts.md | — | — |
| 72 | conventions/naming-standards | A10 | docs/guides/conventions/naming-standards.md | — | — |
| 73 | conventions/security | A10 | docs/guides/conventions/security.md | — | — |
| 74 | conventions/state-management | A10 | docs/guides/conventions/state-management.md | — | — |
| 75 | dev-flow-visualization.html | A10 | docs/guides/dev-flow-visualization.html | — | — |

## Flags

- ⚠️ backend/docs/design.md count-truth: declares 37/38 modules (missing: session-run)
- ⚠️ shared/components/README.md lists 7 of 45 shared components — stale
- ⚠️ A1 auth: review (2026-07-20 > 6 weeks)
- ⚠️ A1 character-hub: review (2026-07-22 > 6 weeks)
- ⚠️ A1 foundations: review (2026-10-30 > 6 weeks)
- ⚠️ A1 radicals: review (2026-07-08 > 6 weeks)
- ⚠️ A3 components: review (2026-08-18 > 6 weeks)
- ⚠️ A10 conventions/api-client: review (2026-08-07 > 6 weeks)
- ⚠️ A10 conventions/backend: review (2026-09-03 > 6 weeks)
- ⚠️ A10 conventions/data-import-scripts: review (2026-07-24 > 6 weeks)
- ⚠️ A10 conventions/naming-standards: review (2026-06-08 > 6 weeks)
- ⚠️ A10 conventions/security: review (2026-06-07 > 6 weeks)
- ⚠️ A10 conventions/state-management: review (2026-06-03 > 6 weeks)
- ⚠️ A10 dev-flow-visualization.html: review (2026-08-18 > 6 weeks)
- ⚠️ features/README.md declares a docs/ per-feature convention; 23 feature(s) lack docs/design.md (assistant, audio-first, bridge, chengyu, content-plan, exam-prep, explain, focus, grammar, hsk, lexical-hub, library, made-for-you, phonetic-clusters, progress, quick-test, session, speaking, speaking-guardrail, today, tone-gate, word-hub, writing-practice)
<!-- /coverage:generated -->
