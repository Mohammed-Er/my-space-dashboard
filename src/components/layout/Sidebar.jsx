import { NavLink, Link } from 'react-router-dom';
import { Plus, X } from 'lucide-react';
import {
  PRIMARY_NAV_ITEMS,
  SECONDARY_NAV_ITEMS,
  SETTINGS_NAV_ITEM,
} from './navConfig';
import { ThemeToggle } from './ThemeToggle';

export function Sidebar({ isOpen, onClose, theme, onThemeChange, activeProjects = [] }) {
  const SettingsIcon = SETTINGS_NAV_ITEM.icon;

  return (
    <aside
      className={`sidebar${isOpen ? ' open' : ''}`}
      aria-label="Main navigation"
    >
      <div className="sidebar-brand">
        <div className="sidebar-avatar" aria-hidden="true">
          M
        </div>
        <span className="sidebar-title">My Space</span>
        <button
          type="button"
          className="sidebar-close-btn"
          onClick={onClose}
          aria-label="Close navigation menu"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="sidebar-nav" aria-label="Primary">
        {PRIMARY_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onClose}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <Icon size={17} strokeWidth={1.9} className="nav-icon" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-projects-card">
        <div className="sidebar-projects-header">
          <span className="sidebar-projects-label">Projects</span>
          <Link
            to="/projects"
            onClick={onClose}
            className="sidebar-projects-add"
            aria-label="Go to Projects and Goals"
            title="Manage projects"
          >
            <Plus size={14} strokeWidth={2.2} />
          </Link>
        </div>

        {activeProjects.length === 0 ? (
          <p className="sidebar-projects-empty">No projects yet.</p>
        ) : (
          <div className="sidebar-projects-list">
            {activeProjects.map((project) => (
              <Link
                key={project.id}
                to={`/projects?project=${project.id}`}
                onClick={onClose}
                className="sidebar-project-link"
                title={project.name}
              >
                <span
                  className="category-dot"
                  style={{ backgroundColor: project.color || '#f36b16' }}
                  aria-hidden="true"
                />
                <span className="sidebar-project-name">{project.name}</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      <nav className="sidebar-nav" aria-label="Workspace">
        {SECONDARY_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <Icon size={17} strokeWidth={1.9} className="nav-icon" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <NavLink
          to={SETTINGS_NAV_ITEM.to}
          onClick={onClose}
          className={({ isActive }) =>
            `sidebar-settings-link${isActive ? ' active' : ''}`
          }
        >
          <SettingsIcon size={16} strokeWidth={1.9} className="nav-icon" />
          <span>{SETTINGS_NAV_ITEM.label}</span>
        </NavLink>
        <ThemeToggle theme={theme} onChange={onThemeChange} />
      </div>
    </aside>
  );
}
