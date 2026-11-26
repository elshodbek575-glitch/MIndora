import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { AppShell } from "@/components/layout/AppShell";
import { PageLoader } from "@/components/ui/States";
import { AuthPage } from "@/pages/Auth";
import { SetupPage } from "@/pages/Setup";

// Route-level code splitting keeps the first load small: Recharts only ships
// with the pages that draw charts.
const OverviewPage = lazy(() => import("@/pages/Overview").then((module) => ({ default: module.OverviewPage })));
const AcademicsPage = lazy(() => import("@/pages/Academics").then((module) => ({ default: module.AcademicsPage })));
const ExtracurricularsPage = lazy(() => import("@/pages/Extracurriculars").then((module) => ({ default: module.ExtracurricularsPage })));
const PlannerPage = lazy(() => import("@/pages/Planner").then((module) => ({ default: module.PlannerPage })));
const StudySpacePage = lazy(() => import("@/pages/StudySpace").then((module) => ({ default: module.StudySpacePage })));
const SkillsPage = lazy(() => import("@/pages/Skills").then((module) => ({ default: module.SkillsPage })));
const GoalsPage = lazy(() => import("@/pages/Goals").then((module) => ({ default: module.GoalsPage })));
const PortfolioPage = lazy(() => import("@/pages/Portfolio").then((module) => ({ default: module.PortfolioPage })));
const ExamsPage = lazy(() => import("@/pages/Exams").then((module) => ({ default: module.ExamsPage })));
const LibraryPage = lazy(() => import("@/pages/Library").then((module) => ({ default: module.LibraryPage })));
const InsightsPage = lazy(() => import("@/pages/Insights").then((module) => ({ default: module.InsightsPage })));
const SettingsPage = lazy(() => import("@/pages/Settings").then((module) => ({ default: module.SettingsPage })));
const NotFoundPage = lazy(() => import("@/pages/NotFound").then((module) => ({ default: module.NotFoundPage })));

export default function App() {
  return (
    <Suspense fallback={<div className="bg-canvas p-6"><PageLoader /></div>}>
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }
        >
          <Route path="/" element={<OverviewPage />} />
          <Route path="/academics" element={<AcademicsPage />} />
          <Route path="/extracurriculars" element={<ExtracurricularsPage />} />
          <Route path="/planner" element={<PlannerPage />} />
          <Route path="/studyspace" element={<StudySpacePage />} />
          <Route path="/skills" element={<SkillsPage />} />
          <Route path="/goals" element={<GoalsPage />} />
          <Route path="/portfolio" element={<PortfolioPage />} />
          <Route path="/exams" element={<ExamsPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/setup" element={<SetupPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
