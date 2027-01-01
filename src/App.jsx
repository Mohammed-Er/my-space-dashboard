import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './components/auth/AuthProvider';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';
import { useTheme } from './hooks/useTheme';
import { TodayPage } from './pages/TodayPage';
import { PlannerPage } from './pages/PlannerPage';
import { HabitsPage } from './pages/HabitsPage';
import { TasksPage } from './pages/TasksPage';
import { ProjectsGoalsPage } from './pages/ProjectsGoalsPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { LearningPage } from './pages/LearningPage';
import { NotesPage } from './pages/NotesPage';
import { ArchivePage } from './pages/ArchivePage';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';

export default function App() {
  const { theme, setTheme, toggleTheme } = useTheme();

  return (
    <AuthProvider>
      <Routes>
        <Route
          path="/login"
          element={<LoginPage theme={theme} onThemeChange={setTheme} />}
        />

        <Route
          element={
            <ProtectedRoute>
              <AppShell
                theme={theme}
                onThemeChange={setTheme}
                onToggleTheme={toggleTheme}
              />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<TodayPage />} />
          <Route path="/planner" element={<PlannerPage />} />
          <Route path="/habits" element={<HabitsPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/projects" element={<ProjectsGoalsPage />} />
          <Route path="/opportunities" element={<OpportunitiesPage />} />
          <Route path="/learning" element={<LearningPage />} />
          <Route path="/notes" element={<NotesPage />} />
          <Route path="/archive" element={<ArchivePage />} />
          <Route
            path="/settings"
            element={<SettingsPage theme={theme} onThemeChange={setTheme} />}
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
