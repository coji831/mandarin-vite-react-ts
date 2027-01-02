/**
 * LearnRoutes.tsx
 *
 * The content and study surfaces that share LearnLayout (nav-less since Story
 * 22.4). Epic 50 Story 50-1 gave each a short address, so they no longer share
 * a URL prefix: `learnRoutes` is a pathless layout route that `Router.tsx`
 * nests inside AppLayout. Old addresses redirect from `legacyRedirects.ts`.
 *
 * Story 18.1: Replaced ContentBrowser index with route navigation.
 * ContentBrowser still works at /library for freeroam browsing.
 * S2 (session = route, not modal): a learning session is a route, never an
 * overlay (design-revalidation-guide.md §4).
 *
 * Story 25-3 / A25 (BM-1 §3, L6): EVERY one of these routes renders for EVERY
 * visitor — a guest gets "Learn — all content … browse/demo (no lock)". Phase
 * is sequencing metadata only and no route may
 * turn it into a prerequisite again.
 *
 * Rework (epic-25) route splits — two archetypes each, deliberately:
 * - `/library/foundations` = the Blueprint (`wizard` / Focus, the sequential
 *   task) and `/library/foundations/reference` = the dense index (`reports` /
 *   Browse).
 * - `/read` = the library (`list` / Browse) and `/read/:passageId` = one reading
 *   session (`detail` / Focus, paper).
 * There is no hub route: a lexical lookup is a PEEK, not a location
 * (rework-proposal §0.6) — the sheet is mounted once in AppLayout and hops live
 * in a store stack.
 */
import { Route } from "react-router-dom";
import {
  assistant_page,
  hsk_bridge,
  hsk_grammar,
  hsk_page,
  quick_test_intro,
  quick_test_question,
  quick_test_result,
  library_foundations,
  library_foundations_reference,
  library_grammar,
  library_idioms,
  library_radicals,
  library_sounds,
  read_typing,
  read_page,
  speak_page,
  speak_prompt,
  start_page,
  start_tone,
  test_mock,
  test_mock_question,
  test_results,
  test_results_sitting,
  write_page,
} from "shared/constants";
import { LearnLayout } from "../shared/layouts/LearnLayout";
import {
  FoundationsPage,
  FoundationsReferencePage,
  RadicalsPage,
  GrammarPage,
  ChengyuPage,
} from "../pages/learn/foundations";
import { PhoneticClustersPage } from "../pages/learn/phonetic-clusters/PhoneticClustersPage";
import { RegisteredOnlyRoute } from "../features/first-visit";
import { StartPage } from "../pages/learn/start/StartPage";
import { ToneGatePage } from "../pages/learn/tone-gate/ToneGatePage";
import { WritingPracticePage } from "../pages/learn/writing-practice/WritingPracticePage";
import { SpeakingPage } from "../pages/learn/speaking/SpeakingPage";
import { SpeakingPromptPage } from "../pages/learn/speaking-prompt/SpeakingPromptPage";
import { ReadersPage } from "../pages/learn/readers/ReadersPage";
import { BridgeTransitionPage } from "../pages/learn/bridge/transition/BridgeTransitionPage";
import { AssistantPage } from "../pages/learn/assistant/AssistantPage";
import { ReadListPage } from "../pages/learn/readers/ReadListPage";
import { TypingPage } from "../pages/learn/readers/TypingPage";
import { HskPage } from "../pages/learn/hsk/HskPage";
import { HskGrammarPage } from "../pages/learn/hsk-grammar/HskGrammarPage";
import { ExamMockIntroPage } from "../pages/learn/exam-prep/ExamMockIntroPage";
import { ExamMockQuestionPage } from "../pages/learn/exam-prep/ExamMockQuestionPage";
import { ExamResultsPage } from "../pages/learn/exam-prep/ExamResultsPage";
import { QuickTestIntroPage } from "../pages/learn/quick-test/QuickTestIntroPage";
import { QuickTestQuestionPage } from "../pages/learn/quick-test/QuickTestQuestionPage";
import { QuickTestResultPage } from "../pages/learn/quick-test/QuickTestResultPage";

export const learnRoutes = (
  <Route element={<LearnLayout />}>
    <Route path={library_foundations} element={<FoundationsPage />} />
    <Route path={library_foundations_reference} element={<FoundationsReferencePage />} />
    {/* Start screen (Epic 52 / Story 52-2): signed-in learners only; a guest is sent to `/`. */}
    <Route
      path={start_page}
      element={
        <RegisteredOnlyRoute>
          <StartPage />
        </RegisteredOnlyRoute>
      }
    />
    {/* Listening practice, the tone step (Epic 52 / Story 52-3): the spoken check is no longer routed; guests go to `/`. */}
    <Route
      path={start_tone}
      element={
        <RegisteredOnlyRoute>
          <ToneGatePage />
        </RegisteredOnlyRoute>
      }
    />
    {/* Speaking hub (Epic 56 Story 56-4) — unguarded (A25); a guest's minutes stay on the device. */}
    <Route path={speak_page} element={<SpeakingPage />} />
    {/* Speaking prompt screen (Epic 56 Story 56-5) — unguarded; guest logs stay local. */}
    <Route path={speak_prompt} element={<SpeakingPromptPage />} />
    {/* Writing practice trace canvas (Epic 36 Story 36-3) — unguarded; rating needs auth. */}
    <Route path={write_page} element={<WritingPracticePage />} />
    <Route path={library_radicals} element={<RadicalsPage />} />
    <Route path={library_grammar} element={<GrammarPage />} />
    <Route path={library_sounds} element={<PhoneticClustersPage />} />
    <Route path={read_page} element={<ReadListPage />} />
    {/* Pinyin typing drill (Epic 54 / Story 54-5): reads only, nothing typed is stored. */}
    <Route path={read_typing} element={<TypingPage />} />
    {/* One reading session = one addressable surface (detail / Focus). */}
    <Route path={`${read_page}/:passageId`} element={<ReadersPage />} />
    <Route path={library_idioms} element={<ChengyuPage />} />
    {/* Path-switch transition wizard (Epic 41 Story 41-8) — unguarded; guest renders nothing. */}
    <Route path={hsk_bridge} element={<BridgeTransitionPage />} />
    {/* Assistant conversation panel (Epic 43 Story 43-08) — unguarded; guests are quota-capped server-side. */}
    <Route path={assistant_page} element={<AssistantPage />} />
    {/* HSK page (Epic 55 Story 55-8): level, counts and resume; unguarded, a guest reads the goal from the device. */}
    <Route path={hsk_page} element={<HskPage />} />
    {/* Grammar patterns by HSK level (Epic 55 / Story 55-10): levels 1 and 2; each row opens the grammar hub. */}
    <Route path={hsk_grammar} element={<HskGrammarPage />} />
    {/* Timed mock (Epic 55 / Story 55-12): the intro, then the 40-question flow; both unguarded, nothing is locked. */}
    <Route path={test_mock} element={<ExamMockIntroPage />} />
    <Route path={test_mock_question} element={<ExamMockQuestionPage />} />
    <Route path={test_results} element={<ExamResultsPage />} />
    {/* A past mock as a whole (Epic 55 / Story 55-13): the same results view, read from the stored sitting. */}
    <Route path={test_results_sitting} element={<ExamResultsPage />} />
    {/* Quick test (Epic 55 / Story 55-14): intro and questions are open to guests; the result needs sign-in. */}
    <Route path={quick_test_intro} element={<QuickTestIntroPage />} />
    <Route path={quick_test_question} element={<QuickTestQuestionPage />} />
    <Route path={quick_test_result} element={<QuickTestResultPage />} />
  </Route>
);
