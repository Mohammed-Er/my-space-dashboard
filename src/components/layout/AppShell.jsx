import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileHeader } from './MobileHeader';
import { ROUTE_TITLES } from './navConfig';
import { AssistantWidget } from '../../features/assistant/AssistantWidget';
import { listActiveProjects } from '../../services/projects';

export function AppShell({ theme, onThemeChange, onToggleTheme }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeProjects, setActiveProjects] = useState([]);
  const { pathname } = useLocation();
  const currentTitle = ROUTE_TITLES[pathname] || 'My Space';

  useEffect(() => {
    let active = true;

    const refresh = async () => {
      const { data, error } = await listActiveProjects();
      if (active && !error) {
        setActiveProjects(data.filter((project) => project.status === 'active'));
      }
    };

    refresh();
    window.addEventListener('myspace:projects-changed', refresh);
    return () => {
      active = false;
      window.removeEventListener('myspace:projects-changed', refresh);
    };
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  return (
    <div className="app-shell">
      <MobileHeader
        title={currentTitle}
        isMenuOpen={sidebarOpen}
        onOpenMenu={() => setSidebarOpen(true)}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        theme={theme}
        onThemeChange={onThemeChange}
        activeProjects={activeProjects}
      />

      <main className="app-main">
        <div className="app-main-inner">
          <Outlet />
        </div>
      </main>

      <AssistantWidget />
    </div>
  );
}
