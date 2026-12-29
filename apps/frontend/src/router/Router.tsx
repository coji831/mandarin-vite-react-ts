/**
 * Router.tsx — Main application router
 *
 * Defines the top-level routing structure for the entire application:
 * - Wraps all authenticated routes in AppLayout (global nav)
 * - Addresses come from `shared/constants/paths.ts`; the content and study
 *   surfaces are `learnRoutes`, and moved addresses redirect from
 *   `legacyRedirects.ts`
 * - `*` → NotFoundPage (one catch-all, inside AppLayout — rework-proposal §10)
 */

import { Route, Routes } from "react-router-dom";
import {
  root,
  session_page,
  test_quiz,
  library_page,
  progress_page,
  progress_exams_page,
  login_page,
  register_page,
  profile_page,
  settings_page,
  admin_telemetry_kpis,
} from "shared/constants";
import { AdminRoute, ProtectedRoute } from "features/auth";
import { learnRoutes } from "./LearnRoutes";
import { LegacyRedirect } from "./LegacyRedirect";
import { LEGACY_REDIRECTS } from "./legacyRedirects";
import { AppLayout } from "../shared/layouts/AppLayout";
import { DashboardPage } from "../pages/dashboard/DashboardPage";
import { SessionPage } from "../pages/session/SessionPage";
import { QuizPage } from "../pages/practices/QuizPage";
import LibraryPage from "../pages/LibraryPage";
import { ProgressPage } from "../pages/ProgressPage";
import { ProgressExamsPage } from "../pages/ProgressExamsPage";
import { LoginPage } from "../pages/LoginPage";
import { RegisterPage } from "../pages/RegisterPage";
import { ProfilePage } from "../pages/ProfilePage";
import { SettingsPage } from "../pages/SettingsPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { TelemetryReportsPage } from "../pages/admin/telemetry/TelemetryReportsPage";

function MainRoutes() {
  return (
    <Routes>
      <Route path={root} element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        {learnRoutes}
        {/* Bare /session is the daily run (51-6); ?type=&filter= keeps the review (epic 57 replaces it). Open to a guest. */}
        <Route path={session_page} element={<SessionPage />} />
        <Route path={test_quiz} element={<QuizPage />} />
        <Route path={library_page} element={<LibraryPage />} />
        <Route path={progress_page} element={<ProgressPage />} />
        <Route path={progress_exams_page} element={<ProgressExamsPage />} />
        <Route path={profile_page} element={<ProfilePage />} />
        <Route path={settings_page} element={<SettingsPage />} />
        <Route path={login_page} element={<LoginPage />} />
        <Route path={register_page} element={<RegisterPage />} />
        {/* Epic 47 Story 47-10: admin KPI reports. Signed-in admins only (AdminRoute redirects others); the API AdminGuard enforces. */}
        <Route
          path={admin_telemetry_kpis}
          element={
            <ProtectedRoute>
              <AdminRoute>
                <TelemetryReportsPage />
              </AdminRoute>
            </ProtectedRoute>
          }
        />
        {LEGACY_REDIRECTS.map(({ from, to }) => (
          <Route key={from} path={from} element={<LegacyRedirect to={to} />} />
        ))}
        {/* One catch-all, INSIDE AppLayout so the chrome stays (rework-proposal
            §10: never render a blank frame). No per-feature 404 fallbacks. */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default MainRoutes;
