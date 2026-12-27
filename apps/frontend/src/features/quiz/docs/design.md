---
purpose: "Quiz feature design spec: layout, strategy architecture, components, tokens and visual acceptance"
status: active
last-verified: 2026-12-18
type: design
audience: agents
---

# Feature: Quiz — Design Spec

**Last Updated:** 2026-12-18 (Story 35-12 comprehension FE view + 8-strategy registry baseline; Epic 26 section added — see §26; body above is the reviewed 2026-07-01 baseline)
**Status:** Reviewed (baseline) · Implemented (8 registered strategies — Epic 26 formats + Epic 35 `comprehension`)

---

## Figma Reference

- **File:** (not yet linked — add Figma file URL here)
- **Frame:** Quiz Session (Wireframe Section 4.6)

---

## Layout

Quiz sessions use a single-page pattern with phase-based routing. All quiz types go through the same page and are distinguished by `?type=` query parameter.

| Route                                          | Component         | Purpose                                              |
| ---------------------------------------------- | ----------------- | ---------------------------------------------------- |
| `/test/quiz?type=<strategy>`                   | `QuizSessionPage` | Active quiz session                                  |
| `/test/quiz?type=comprehension&passageId=<id>` | `QuizSessionPage` | Passage comprehension session (`passageId` required) |
| `/test/quiz`                                   | `QuizPage`        | Quiz picker — the `QuizCard` entry surface           |

Story 35-12: comprehension is passage-based. The `passageId` query param is the
route-scoped source (also added to `SEARCH_PARAMS.passageId`) and is threaded
`QuizPage` → `QuizSessionPage` → `useQuizEngine` → store `initialize` →
`quizService.fetchQuestions` / `createQuizAttempt`. The backend rejects
`GET /v1/quiz/questions?type=comprehension` without it; the quiz feature does
not invent a passage-selection route or cross-import the readers feature.

---

## Architecture (Strategy Pattern)

The quiz system uses the **Strategy Pattern**:

- `QuizStrategy` interface in `types/engine.ts` defines the contract
- Strategies registered in `engine/strategies/quizStrategyRegistry.ts`, with their ids listed in `shared/constants/quizTypes.ts` (8):
  - `audio-to-pinyin-tone`, `ime-simulator`, `radical-gate`, `cloze`, `sentence-building`, `listening-dictation`, `tone-judgment`, `comprehension`
- Each strategy implements `generateQuestions()` and `evaluateAnswer()`
- **Note:** `audio-to-type` and `pinyin-to-char` are **not** registered strategies — the registry contains only the eight above. The tone-sandhi drill (`SandhiDrill`) is a **foundations widget** (`features/foundations/components/tones/SandhiDrill.tsx`) served by its own `GET /v1/quiz/sandhi-drill/questions` endpoint — an explicit non-registry exception, not a quiz strategy (Story 21.17)
- **Epic 26 delta:** the registry grew from 3 to 7 strategies — `cloze`, `sentence-building`, `listening-dictation`, `tone-judgment` joined the three above (now shipped and listed in the as-built registry above). The delta, the archetype/anatomy for it, and the data contract are specified in §26.
- **Epic 35 / Story 35-12 delta:** `comprehension` joins the FE registry (`ComprehensionStrategy`, `StrategyType` + `QUESTION_VIEWS` + phase-3 `PHASE_CONFIGS`). Its questions come from a passage: `GET /v1/quiz/questions?type=comprehension&passageId=…` returns `answerMode: "choice" | "typed"` with `acceptedAnswers` on the typed item. The strategy normalises `choices` into the `options`/`prompt` shape `MultipleChoiceView` already reads and preserves the comprehension fields for `ComprehensionQuestionView`. Typed answers submit through the existing answer body (`pinyinInput` = typed text, `selectedTone` 0, `category: "comprehension"`) and are graded server-side — the local evaluation never claims a typed verdict true; the store replaces the optimistic verdict with the server's and rebuilds the authored feedback via `feedbackFor`. `comprehension` joins `AUTHORED_ANNOUNCEMENT_STRATEGIES`; `FeedbackView` names the answer on an incorrect result. `FeedbackView` stays the router-level `FEEDBACK` phase and is never nested in the question view.

---

## Components

| Component                   | Source                                            | Notes                                                                   |
| --------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------- |
| `QuizPage`                  | `pages/practices/QuizPage.tsx`                    | Entry point — routes by `?type=` param                                  |
| `QuizSessionPage`           | `pages/practices/QuizSessionPage.tsx`             | Session orchestrator with header + timer + progress                     |
| `QuizRouter`                | Custom in `components/`                           | Phase-based view switch (LOADING→QUESTION→INPUT→FEEDBACK→RESULTS)       |
| `QuestionView`              | Custom in `components/`                           | Standard question display                                               |
| `IMEQuestionView`           | Custom in `components/ime-input/`                 | IME simulator input view                                                |
| `MultipleChoiceView`        | Custom in `components/`                           | Multiple choice for radical-gate + comprehension choice branch          |
| `ComprehensionQuestionView` | Custom in `components/formats/`                   | Comprehension container (typed input + choice via `MultipleChoiceView`) |
| `FeedbackView`              | Custom in `components/`                           | Answer feedback with explanation (incl. comprehension copy)             |
| `QuizResults`               | Custom in `components/results/`                   | End-of-quiz score summary                                               |
| `CategoryBreakdown`         | Custom in `components/results/`                   | Per-category performance breakdown                                      |
| `PhaseGateBadge`            | Custom in `components/results/`                   | Phase gate pass/fail badge                                              |
| `Timer`                     | Custom in `components/`                           | Countdown timer per question                                            |
| `QuizProgressBar`           | Custom (composes `shared/components/ProgressBar`) | Score progress bar with pass/fail threshold                             |
| `QuizCard`                  | Custom in `components/`                           | Quiz picker on the `/test/quiz` entry surface                           |
| `AudioPlayer`               | Custom in `components/`                           | Audio playback for aural questions                                      |
| `AnswerInput`               | Custom in `components/`                           | Text input for pinyin/character answers                                 |
| `PinyinToneInput`           | Custom in `components/inputs/`                    | Combined pinyin + tone input                                            |

### States (phase-based routing)

| Phase      | Component                                                                         | Description                            |
| ---------- | --------------------------------------------------------------------------------- | -------------------------------------- |
| `LOADING`  | Spinner                                                                           | Fetching questions from backend        |
| `QUESTION` | `QuestionView` / `IMEQuestionView` / `MultipleChoiceView` / question-format views | Showing question + input               |
| `INPUT`    | Same as QUESTION                                                                  | (Second pass for multi-step questions) |
| `FEEDBACK` | `FeedbackView` (router-level; never nested inside a format view)                  | Showing correct answer + explanation   |
| `RESULTS`  | `QuizResults`                                                                     | Score summary + pass/fail              |
| `ERROR`    | Error card (`ErrorScreen`)                                                        | Error message + retry button           |

`ComprehensionQuestionView` states: default/typed (labelled `Input`, Submit
`aria-disabled` until non-empty and while submitting, Enter with IME guard,
heading focus on question swap), choice (`MultipleChoiceView` as-is), loading
(submit spinner + `aria-busy`), empty (`Empty` + exit), inline error (`Alert`
tone error + Try again), edge (graded verdict via router `FEEDBACK`). No new
registry entry or CSS file: it composes spine/shared primitives and uses
`Quiz.css`'s `.quiz-question` measure.

---

## Shared Components Reused

| Component     | Source                          |
| ------------- | ------------------------------- |
| `Button`      | `shared/components/Button`      |
| `ProgressBar` | `shared/components/ProgressBar` |

---

## Design Tokens Used

### Colors

| Token   | CSS Variable      | Usage                             |
| ------- | ----------------- | --------------------------------- |
| Success | `--color-success` | Correct answer indicator          |
| Error   | `--color-error`   | Wrong answer indicator            |
| Primary | `--accent-fill`   | Interactive elements, phase badge |
| Warning | `--color-warn`    | Timer warning state               |
| —       | `--ink-1`         | Question text                     |
| —       | `--ink-2`         | Instructions, hints               |
| —       | `--card`          | Card backgrounds                  |

### Typography

| Element         | Class             | Size      |
| --------------- | ----------------- | --------- |
| Question        | `.font-lg`        | 16px      |
| Character glyph | `.font-4xl`+      | 36px+     |
| Timer           | `.font-xl fw-700` | 20px bold |
| Score           | `.font-xl`        | 20px      |

### Layout Classes

| Class                             | Usage                                             |
| --------------------------------- | ------------------------------------------------- |
| `.quiz-session-page`              | Page wrapper; `max-width: 700px` (defined in CSS) |
| `Box variant="dark"`              | Card surface for header, progress, quiz cards     |
| `.flex-col-center`                | Centered column                                   |
| `.gap-md` / `.gap-lg` / `.gap-xl` | Flex gaps                                         |
| `.p-xl`                           | Page padding                                      |

---

## Visual Acceptance Criteria

- [ ] Loading state shows spinner with "Loading quiz..." text
- [ ] Question view shows character/info + input area + timer + progress bar
- [ ] IME question shows IME input simulation
- [ ] Feedback view shows correct/incorrect + explanation
- [ ] Results view shows score, pass/fail badge, category breakdown
- [ ] Timer visually warns when time is low
- [ ] All colors reference CSS variables
- [ ] WCAG AA contrast ratios
- [ ] ARIA labels on all interactive elements
- [ ] Keyboard navigable (Tab, Enter, number keys for options)
- [ ] Verified via Playwright browser screenshot

---

## Epic 26 design record

The per-epic design work that used to live in this file was extracted on 2026-10-31, because the file had
reached 64,262 B against a 32,505 B leaf cap and held two subjects:

- [`design-spec.md`](../../../../docs/issue-implementation/epic-26-practice-calibration/design-spec.md) —
  the revalidation verdict, the per-epic spec, and the completion-slot contract.
- [`design-contracts.md`](../../../../docs/issue-implementation/epic-26-practice-calibration/design-contracts.md) —
  the per-format surfaces (Q6, Q7, Q9, Q10), the data and answer contracts, the story slicing, the token
  budget and the open decisions.

Epic 26 is closed; those files are the record, not a live spec.
