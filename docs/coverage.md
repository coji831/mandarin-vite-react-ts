

<!-- coverage:generated -->
<!-- generated 2026-12-18 by scripts/generate-system-map.mjs — DO NOT EDIT; run `npm run generate:system-map` -->

# Coverage Ledger (generated)

Answers *“is everything documented?”* across the whole system. Rows are derived from the filesystem + leaf front-matter + machine-check catalogs — never hand-synced. Active-only score (retired/doc-only/n/a excluded). See `docs/README.md` for the aggregate map rows.

## Scoreboard

| Area | Documented | Partial | Undocumented | Active | Total |
| --- | --- | --- | --- | --- | --- |
| A1 Frontend Features | 0 | 8 | 10 | 18 | 18 |
| A2 Frontend Pages | 21 | 0 | 0 | 21 | 23 |
| A3 Frontend Shared | 0 | 1 | 11 | 12 | 12 |
| A4 Backend Modules | 19 | 2 | 0 | 21 | 21 |
| A5 Backend Shared / Infra | 8 | 0 | 0 | 8 | 8 |
| A6 Packages | 0 | 0 | 3 | 3 | 3 |
| A7 Content / Data | 0 | 9 | 0 | 9 | 9 |
| A8 Infra | 1 | 2 | 0 | 3 | 4 |
| A9 Tooling / Scripts | 0 | 2 | 0 | 2 | 2 |
| A10 Agentic / Dev-Flow | 36 | 7 | 0 | 43 | 43 |


<a id="a1"></a>

## A1 — Frontend Features (18)  ·  score 0/18 documented · 8 partial · 10 undocumented

| Unit | Code | Doc | Status | Debt | Gate |
| --- | --- | --- | --- | --- | --- |
| auth | ✅ | apps/frontend/src/features/auth/docs/design.md | **partial** ⚠️ review (last-verified 2026-07-20 > 6 weeks) | — | module-boundaries |
| character-hub | ✅ | apps/frontend/src/features/character-hub/docs/design.md | **partial** ⚠️ review (last-verified 2026-07-22 > 6 weeks) | — | module-boundaries |
| chengyu | ✅ | — | **undocumented** | **write features/chengyu/docs/design.md** | module-boundaries |
| dashboard | ✅ | apps/frontend/src/features/dashboard/docs/design.md | **partial** ⚠️ review (last-verified 2026-08-18 > 6 weeks) | — | module-boundaries |
| foundations | ✅ | apps/frontend/src/features/foundations/docs/design.md | **partial** ⚠️ review (last-verified 2026-10-30 > 6 weeks) | — | module-boundaries |
| goal-router | ✅ | — | **undocumented** | **write features/goal-router/docs/design.md** | module-boundaries |
| grammar | ✅ | — | **undocumented** | **write features/grammar/docs/design.md** | module-boundaries |
| lexical-hub | ✅ | — | **undocumented** | **write features/lexical-hub/docs/design.md** | module-boundaries |
| library | ✅ | — | **undocumented** | **write features/library/docs/design.md** | module-boundaries |
| phonetic-clusters | ✅ | — | **undocumented** | **write features/phonetic-clusters/docs/design.md** | module-boundaries |
| progress | ✅ | — | **undocumented** | **write features/progress/docs/design.md** | module-boundaries |
| quiz | ✅ | apps/frontend/src/features/quiz/docs/design.md | **partial** ⚠️ review (last-verified 2026-10-31 > 6 weeks) | — | module-boundaries |
| radicals | ✅ | apps/frontend/src/features/radicals/docs/design.md | **partial** ⚠️ review (last-verified 2026-07-08 > 6 weeks) | — | module-boundaries |
| readers | ✅ | apps/frontend/src/features/readers/docs/design.md | **partial** ⚠️ review (last-verified 2026-10-29 > 6 weeks) | — | module-boundaries |
| review | ✅ | apps/frontend/src/features/review/docs/design.md | **partial** ⚠️ review (last-verified 2026-07-20 > 6 weeks) | — | module-boundaries |
| speaking | ✅ | — | **undocumented** | **write features/speaking/docs/design.md** | module-boundaries |
| tone-gate | ✅ | — | **undocumented** | **write features/tone-gate/docs/design.md** | module-boundaries |
| word-hub | ✅ | — | **undocumented** | **write features/word-hub/docs/design.md** | module-boundaries |

<a id="a2"></a>

## A2 — Frontend Pages (23)  ·  score 21/21 documented · 0 partial · 0 undocumented

| Unit | Code | Doc | Status | Debt | Gate |
| --- | --- | --- | --- | --- | --- |
| / | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /learn | — | docs/guides/design/page-archetypes.md | doc-only (route without page container (redirect/planned)) | — | page-inventory |
| /practices | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /library | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /learn/readers | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /learn/radicals | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /learn/grammar | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /learn/chengyu | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /practices/review | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /practices/quiz | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /progress | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /auth/login | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /auth/register | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /settings | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /profile | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /learn/foundations | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /learn/foundations/reference | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /learn/goal-router | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /learn/tone-gate | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /learn/speaking | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /learn/phonetic-clusters | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |
| /learn/basic | — | — | doc-only (route without page container (redirect/planned)) | — | page-inventory |
| * | ✅ | docs/guides/design/page-archetypes.md | documented | — | page-inventory |

<a id="a3"></a>

## A3 — Frontend Shared (12)  ·  score 0/12 documented · 1 partial · 11 undocumented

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
| services | ✅ | — | **undocumented** | **write doc for services** | design-audit |
| store | ✅ | — | **undocumented** | **write doc for store** | design-audit |
| types | ✅ | — | **undocumented** | **write doc for types** | design-audit |

<a id="a4"></a>

## A4 — Backend Modules (21)  ·  score 19/21 documented · 2 partial · 0 undocumented

| Unit | Code | Doc | Status | Debt | Gate |
| --- | --- | --- | --- | --- | --- |
| activity | ✅ | apps/backend/docs/design.md | **partial** ⚠️ design.md line + epic docs; no API spec (per-domain or shared openapi.yaml) | — | module-boundaries |
| ai | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| audio | ✅ | apps/backend/docs/api/tts.md | documented | — | module-boundaries |
| auth | ✅ | apps/backend/docs/api/auth.md | documented | — | module-boundaries |
| characters | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| chengyu | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| foundations | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| goal-router | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| grammar | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| health | ✅ | apps/backend/docs/api/health.md | documented | — | module-boundaries |
| mnemonics | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| observability | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| phonetic-clusters | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| progression | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| quiz | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| radicals | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| readers | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| review | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |
| speech-scoring | ✅ | apps/backend/docs/design.md | **partial** ⚠️ design.md line + epic docs; no API spec (per-domain or shared openapi.yaml) | — | module-boundaries |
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

## A6 — Packages (3)  ·  score 0/3 documented · 0 partial · 3 undocumented

| Unit | Code | Doc | Status | Debt | Gate |
| --- | --- | --- | --- | --- | --- |
| shared-constants | ✅ | — | **undocumented** | **write packages/shared-constants/README.md** | typecheck/build |
| shared-types | ✅ | — | **undocumented** | **write packages/shared-types/README.md** | typecheck/build |
| shared-utils | ✅ | — | **undocumented** | **write packages/shared-utils/README.md** | typecheck/build |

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

## A8 — Infra (4)  ·  score 1/3 documented · 2 partial · 0 undocumented

| Unit | Code | Doc | Status | Debt | Gate |
| --- | --- | --- | --- | --- | --- |
| terraform/ | ✅ | terraform/README.md | **partial** ⚠️ review (last-verified 2026-09-04 > 6 weeks) | — | terraform plan workflows |
| .github/workflows/ | ✅ | docs/guides/operations/infrastructure.md | **partial** ⚠️ review (last-verified 2026-06-12 > 6 weeks) | — | terraform plan workflows |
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
| **Agentic layer (instructions 16 + agents 9 + skills 8)** | ✅ | .github/copilot-instructions.md | **documented** ⚠️ layer-level: `**Last updated:** 2026-11-04` | — | check:system-map |
| instructions/a11y-floor | ✅ | .github/instructions/a11y-floor.instructions.md | documented | — | check:system-map |
| instructions/backend-error-messages | ✅ | .github/instructions/backend-error-messages.instructions.md | documented | — | check:system-map |
| instructions/documentation-standards | ✅ | .github/instructions/documentation-standards.instructions.md | documented | — | check:system-map |
| instructions/frontend-api-client | ✅ | .github/instructions/frontend-api-client.instructions.md | documented | — | check:system-map |
| instructions/frontend-component-architecture | ✅ | .github/instructions/frontend-component-architecture.instructions.md | documented | — | check:system-map |
| instructions/frontend-css-styling | ✅ | .github/instructions/frontend-css-styling.instructions.md | documented | — | check:system-map |
| instructions/frontend-input-handling | ✅ | .github/instructions/frontend-input-handling.instructions.md | documented | — | check:system-map |
| instructions/prisma-schema-changes | ✅ | .github/instructions/prisma-schema-changes.instructions.md | documented | — | check:system-map |
| instructions/quiz-architecture | ✅ | .github/instructions/quiz-architecture.instructions.md | documented | — | check:system-map |
| instructions/quiz-grading-normalization | ✅ | .github/instructions/quiz-grading-normalization.instructions.md | documented | — | check:system-map |
| instructions/react-external-libs | ✅ | .github/instructions/react-external-libs.instructions.md | documented | — | check:system-map |
| instructions/storybook-production-alignment | ✅ | .github/instructions/storybook-production-alignment.instructions.md | documented | — | check:system-map |
| instructions/testing-standards | ✅ | .github/instructions/testing-standards.instructions.md | documented | — | check:system-map |
| instructions/theme-delta | ✅ | .github/instructions/theme-delta.instructions.md | documented | — | check:system-map |
| instructions/ui-composition | ✅ | .github/instructions/ui-composition.instructions.md | documented | — | check:system-map |
| instructions/uiux-design-protocol | ✅ | .github/instructions/uiux-design-protocol.instructions.md | documented | — | check:system-map |
| agents/architect | ✅ | .github/agents/architect.agent.md | documented | — | check:system-map |
| agents/backend-engineer | ✅ | .github/agents/backend-engineer.agent.md | documented | — | check:system-map |
| agents/code-reviewer | ✅ | .github/agents/code-reviewer.agent.md | documented | — | check:system-map |
| agents/docs-writer | ✅ | .github/agents/docs-writer.agent.md | documented | — | check:system-map |
| agents/frontend-engineer | ✅ | .github/agents/frontend-engineer.agent.md | documented | — | check:system-map |
| agents/governor-v5 | ✅ | .github/agents/governor-v5.agent.md | documented | — | check:system-map |
| agents/hermes | ✅ | .github/agents/hermes.agent.md | documented | — | check:system-map |
| agents/investigator | ✅ | .github/agents/investigator.agent.md | documented | — | check:system-map |
| agents/uiux-designer | ✅ | .github/agents/uiux-designer.agent.md | documented | — | check:system-map |
| skills/add-a-gate | ✅ | .github/skills/add-a-gate/SKILL.md | documented | — | check:system-map |
| skills/backend-audit | ✅ | .github/skills/backend-audit/SKILL.md | documented | — | check:system-map |
| skills/epic-build | ✅ | .github/skills/epic-build/SKILL.md | documented | — | check:system-map |
| skills/epic-close | ✅ | .github/skills/epic-close/SKILL.md | documented | — | check:system-map |
| skills/epic-plan | ✅ | .github/skills/epic-plan/SKILL.md | documented | — | check:system-map |
| skills/frontend-audit | ✅ | .github/skills/frontend-audit/SKILL.md | documented | — | check:system-map |
| skills/quality-gates | ✅ | .github/skills/quality-gates/SKILL.md | documented | — | check:system-map |
| skills/ship-pr | ✅ | .github/skills/ship-pr/SKILL.md | documented | — | check:system-map |
| conventions/api-client | ✅ | docs/guides/conventions/api-client.md | **partial** ⚠️ review (last-verified 2026-08-07 > 6 weeks) | — | check:system-map |
| conventions/backend | ✅ | docs/guides/conventions/backend.md | **partial** ⚠️ review (last-verified 2026-09-03 > 6 weeks) | — | check:system-map |
| conventions/data-import-scripts | ✅ | docs/guides/conventions/data-import-scripts.md | **partial** ⚠️ review (last-verified 2026-07-24 > 6 weeks) | — | check:system-map |
| conventions/frontend | ✅ | docs/guides/conventions/frontend.md | documented | — | check:system-map |
| conventions/git | ✅ | docs/guides/conventions/git.md | documented | — | check:system-map |
| conventions/naming-standards | ✅ | docs/guides/conventions/naming-standards.md | **partial** ⚠️ review (last-verified 2026-06-08 > 6 weeks) | — | check:system-map |
| conventions/security | ✅ | docs/guides/conventions/security.md | **partial** ⚠️ review (last-verified 2026-06-07 > 6 weeks) | — | check:system-map |
| conventions/state-management | ✅ | docs/guides/conventions/state-management.md | **partial** ⚠️ review (last-verified 2026-06-03 > 6 weeks) | — | check:system-map |
| copilot-instructions.md | ✅ | .github/copilot-instructions.md | documented | — | check:system-map |
| dev-flow-visualization.html | ✅ | docs/guides/dev-flow-visualization.html | **partial** ⚠️ review (last-verified 2026-08-18 > 6 weeks) | — | check:system-map |

## Doc-Debt Queue

Priority: (1) shipped + `undocumented` → (2) `partial` with declared gaps → (3) `doc-only` (planned, informational). Each row may read `target:`/`debt-owner:` from the leaf's front-matter; otherwise the default target/owner below.

| # | Unit | Area | Doc | Debt | Owner |
| --- | --- | --- | --- | --- | --- |
| 1 | chengyu | A1 | — | **write features/chengyu/docs/design.md** | — |
| 2 | goal-router | A1 | — | **write features/goal-router/docs/design.md** | — |
| 3 | grammar | A1 | — | **write features/grammar/docs/design.md** | — |
| 4 | lexical-hub | A1 | — | **write features/lexical-hub/docs/design.md** | — |
| 5 | library | A1 | — | **write features/library/docs/design.md** | — |
| 6 | phonetic-clusters | A1 | — | **write features/phonetic-clusters/docs/design.md** | — |
| 7 | progress | A1 | — | **write features/progress/docs/design.md** | — |
| 8 | speaking | A1 | — | **write features/speaking/docs/design.md** | — |
| 9 | tone-gate | A1 | — | **write features/tone-gate/docs/design.md** | — |
| 10 | word-hub | A1 | — | **write features/word-hub/docs/design.md** | — |
| 11 | api | A3 | — | **write doc for api** | — |
| 12 | audio | A3 | — | **write doc for audio** | — |
| 13 | config | A3 | — | **write doc for config** | — |
| 14 | constants | A3 | — | **write doc for constants** | — |
| 15 | errors | A3 | — | **write doc for errors** | — |
| 16 | hooks | A3 | — | **write doc for hooks** | — |
| 17 | hub-entry | A3 | — | **write doc for hub-entry** | — |
| 18 | layouts | A3 | — | **write doc for layouts** | — |
| 19 | services | A3 | — | **write doc for services** | — |
| 20 | store | A3 | — | **write doc for store** | — |
| 21 | types | A3 | — | **write doc for types** | — |
| 22 | shared-constants | A6 | — | **write packages/shared-constants/README.md** | — |
| 23 | shared-types | A6 | — | **write packages/shared-types/README.md** | — |
| 24 | shared-utils | A6 | — | **write packages/shared-utils/README.md** | — |
| 25 | auth | A1 | apps/frontend/src/features/auth/docs/design.md | — | — |
| 26 | character-hub | A1 | apps/frontend/src/features/character-hub/docs/design.md | — | — |
| 27 | dashboard | A1 | apps/frontend/src/features/dashboard/docs/design.md | — | — |
| 28 | foundations | A1 | apps/frontend/src/features/foundations/docs/design.md | — | — |
| 29 | quiz | A1 | apps/frontend/src/features/quiz/docs/design.md | — | — |
| 30 | radicals | A1 | apps/frontend/src/features/radicals/docs/design.md | — | — |
| 31 | readers | A1 | apps/frontend/src/features/readers/docs/design.md | — | — |
| 32 | review | A1 | apps/frontend/src/features/review/docs/design.md | — | — |
| 33 | components | A3 | apps/frontend/src/shared/components/README.md | — | — |
| 34 | activity | A4 | apps/backend/docs/design.md | — | — |
| 35 | speech-scoring | A4 | apps/backend/docs/design.md | — | — |
| 36 | characters | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 37 | pinyin | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 38 | radicals | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 39 | references | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 40 | seed | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 41 | strokes | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 42 | tones | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 43 | words | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 44 | manifest.json | A7 | docs/guides/data/seed-pipeline.md | — | — |
| 45 | terraform/ | A8 | terraform/README.md | — | — |
| 46 | .github/workflows/ | A8 | docs/guides/operations/infrastructure.md | — | — |
| 47 | scripts/ | A9 | gate tables (quality-gates skills) | — | — |
| 48 | tools/ | A9 | — | — | — |
| 49 | conventions/api-client | A10 | docs/guides/conventions/api-client.md | — | — |
| 50 | conventions/backend | A10 | docs/guides/conventions/backend.md | — | — |
| 51 | conventions/data-import-scripts | A10 | docs/guides/conventions/data-import-scripts.md | — | — |
| 52 | conventions/naming-standards | A10 | docs/guides/conventions/naming-standards.md | — | — |
| 53 | conventions/security | A10 | docs/guides/conventions/security.md | — | — |
| 54 | conventions/state-management | A10 | docs/guides/conventions/state-management.md | — | — |
| 55 | dev-flow-visualization.html | A10 | docs/guides/dev-flow-visualization.html | — | — |
| 56 | /learn | A2 | docs/guides/design/page-archetypes.md | — | — |
| 57 | /learn/basic | A2 | — | — | — |

## Flags

- ⚠️ shared/components/README.md lists 7 of 42 shared components — stale
- ⚠️ A1 auth: review (2026-07-20 > 6 weeks)
- ⚠️ A1 character-hub: review (2026-07-22 > 6 weeks)
- ⚠️ A1 dashboard: review (2026-08-18 > 6 weeks)
- ⚠️ A1 foundations: review (2026-10-30 > 6 weeks)
- ⚠️ A1 quiz: review (2026-10-31 > 6 weeks)
- ⚠️ A1 radicals: review (2026-07-08 > 6 weeks)
- ⚠️ A1 readers: review (2026-10-29 > 6 weeks)
- ⚠️ A1 review: review (2026-07-20 > 6 weeks)
- ⚠️ A3 components: review (2026-08-18 > 6 weeks)
- ⚠️ A8 terraform/: review (2026-09-04 > 6 weeks)
- ⚠️ A8 .github/workflows/: review (2026-06-12 > 6 weeks)
- ⚠️ A10 conventions/api-client: review (2026-08-07 > 6 weeks)
- ⚠️ A10 conventions/backend: review (2026-09-03 > 6 weeks)
- ⚠️ A10 conventions/data-import-scripts: review (2026-07-24 > 6 weeks)
- ⚠️ A10 conventions/naming-standards: review (2026-06-08 > 6 weeks)
- ⚠️ A10 conventions/security: review (2026-06-07 > 6 weeks)
- ⚠️ A10 conventions/state-management: review (2026-06-03 > 6 weeks)
- ⚠️ A10 dev-flow-visualization.html: review (2026-08-18 > 6 weeks)
- ⚠️ A10 agentic layer: copilot-instructions.md `**Last updated:** 2026-11-04` > 6 weeks — layer-level review
- ⚠️ features/README.md declares a docs/ per-feature convention; 10 feature(s) lack docs/design.md (chengyu, goal-router, grammar, lexical-hub, library, phonetic-clusters, progress, speaking, tone-gate, word-hub)
<!-- /coverage:generated -->
