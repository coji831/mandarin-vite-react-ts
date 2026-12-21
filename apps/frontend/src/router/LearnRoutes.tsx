/**
 * LearnRoutes.tsx
 *
 * Defines the routing for the Learn section (/learn/* routes):
 * - Uses LearnLayout (nav-less since Story 22.4 — Learn tabs live in the
 *   sidebar's Learn group)
 * - Index route redirects to /learn/foundations
 * - Each content type has its own route (dedicated page or placeholder)
 * - Old routes (flashcards, basic) redirect to /learn/foundations
 *
 * Story 18.1: Replaced ContentBrowser index with route navigation.
 * ContentBrowser still works at /library for freeroam browsing.
 * S2 (session = route, not modal): a learning session is a route, never an
 * overlay (design-revalidation-guide.md §4).
 *
 * Story 25-3 / A25 (BM-1 §3, L6): EVERY Learn route renders for EVERY visitor
 * — a guest gets "Learn — all content … browse/demo (no lock)". The local
 * `PhaseGate` helper and its three wrappers (grammar / readers / chengyu) were
 * deleted here; the aliases and the index redirect are unaffected. Phase is
 * sequencing metadata only (`shared/constants/learnNav.ts`) and no route may
 * turn it into a prerequisite again.
 *
 * Rework (epic-25) route splits — two archetypes each, deliberately:
 * - `/learn/foundations` = the Blueprint (`wizard` / Focus, the sequential task)
 *   and `/learn/foundations/reference` = the dense index (`reports` / Browse).
 * - `/learn/readers` = the library (`list` / Browse) and
 *   `/learn/readers/:passageId` = one reading session (`detail` / Focus, paper).
 * There is no `/learn/hub/:entityType/:entityId` route: a lexical lookup is a
 * PEEK, not a location (rework-proposal §0.6) — the sheet is mounted once in
 * AppLayout and hops live in a store stack.
 */
import { Navigate, Route, Routes } from "react-router-dom";
import { practices_quiz, practices_review } from "shared/constants";
import { LearnLayout } from "../shared/layouts/LearnLayout";
import {
  FoundationsPage,
  FoundationsReferencePage,
  RadicalsPage,
  GrammarPage,
  ChengyuPage,
} from "../pages/learn/foundations";
import { PhoneticClustersPage } from "../pages/learn/phonetic-clusters/PhoneticClustersPage";
import { GoalRouterPage } from "../pages/learn/goal-router/GoalRouterPage";
import { ToneGatePage } from "../pages/learn/tone-gate/ToneGatePage";
import { WritingPracticePage } from "../pages/learn/writing-practice/WritingPracticePage";
import { SpeakingPage } from "../pages/learn/speaking/SpeakingPage";
import { SpeakingPromptPage } from "../pages/learn/speaking-prompt/SpeakingPromptPage";
import { ReadersPage } from "../features/readers";
import { BridgeTransitionPage } from "../pages/learn/bridge/transition/BridgeTransitionPage";
import { AssistantPage } from "../pages/learn/assistant/AssistantPage";
import { MadeForYouPage } from "../pages/learn/made-for-you/MadeForYouPage";
import { ExamPrepPage } from "../pages/learn/exam-prep/ExamPrepPage";
import { ExamMockPage } from "../pages/learn/exam-prep/ExamMockPage";
import { ExamResultsPage } from "../pages/learn/exam-prep/ExamResultsPage";

export function LearnRoutes() {
  return (
    <Routes>
      <Route element={<LearnLayout />}>
        <Route index element={<Navigate to="/learn/foundations" replace />} />
        <Route path="foundations" element={<FoundationsPage />} />
        <Route path="foundations/reference" element={<FoundationsReferencePage />} />
        {/* Goal router wizard (Epic 30) — reachable by guest and registered; no guard. */}
        <Route path="goal-router" element={<GoalRouterPage />} />
        {/* Tone-gate wizard (Epic 31 Story 31-8) — unguarded (Q10); no redirect. */}
        <Route path="tone-gate" element={<ToneGatePage />} />
        {/* Speaking practice (Epic 31 Story 31-7) — unguarded (A25); format via ?format= */}
        <Route path="speaking" element={<SpeakingPage />} />
        {/* Speaking guardrail prompt (Epic 37 Story 37-6) — unguarded; guest logs stay local. */}
        <Route path="speaking-prompt" element={<SpeakingPromptPage />} />
        {/* Writing practice trace canvas (Epic 36 Story 36-3) — unguarded; rating needs auth. */}
        <Route path="writing-practice" element={<WritingPracticePage />} />
        {/* Future content type placeholders */}
        <Route path="radicals" element={<RadicalsPage />} />
        <Route path="grammar" element={<GrammarPage />} />
        <Route path="phonetic-clusters" element={<PhoneticClustersPage />} />
        <Route path="readers" element={<ReadersPage />} />
        {/* One reading session = one addressable surface (detail / Focus). */}
        <Route path="readers/:passageId" element={<ReadersPage />} />
        <Route path="chengyu" element={<ChengyuPage />} />
        {/* Path-switch transition wizard (Epic 41 Story 41-8) — unguarded; guest renders nothing. */}
        <Route path="bridge/transition" element={<BridgeTransitionPage />} />
        {/* Assistant conversation panel (Epic 43 Story 43-08) — unguarded; guests are quota-capped server-side. */}
        <Route path="assistant" element={<AssistantPage />} />
        {/* Made-for-You lesson (Epic 44 Story 44-07): unguarded; guests are quota-capped server-side. */}
        <Route path="made-for-you" element={<MadeForYouPage />} />
        {/* HSK exam prep (Epic 46 Story 46-7): picker, timed mock, results; unguarded, guests score session-locally. */}
        <Route path="exam-prep" element={<ExamPrepPage />} />
        <Route path="exam-prep/mock" element={<ExamMockPage />} />
        <Route path="exam-prep/results" element={<ExamResultsPage />} />
        {/* Redirect old routes */}
        <Route path="flashcards/*" element={<Navigate to="/learn/foundations" replace />} />
        <Route path="quiz" element={<Navigate to={practices_quiz} replace />} />
        <Route path="review" element={<Navigate to={practices_review} replace />} />
        <Route path="basic" element={<Navigate to="/learn/foundations" replace />} />
      </Route>
    </Routes>
  );
}
