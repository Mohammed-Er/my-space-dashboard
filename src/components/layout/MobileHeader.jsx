import { Menu, Moon, Sun } from 'lucide-react';

export function MobileHeader({ title, isMenuOpen, onOpenMenu, theme, onToggleTheme }) {
  return (
    <header className="mobile-header">
      <div className="mobile-header-left">
        <button
          type="button"
          className="icon-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          aria-expanded={isMenuOpen}
        >
          <Menu size={18} strokeWidth={2} />
        </button>
        <span className="mobile-header-title">{title}</span>
      </div>

      <button
        type="button"
        className="icon-btn"
        onClick={onToggleTheme}
        aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
      >
        {theme === 'light' ? <Moon size={16} strokeWidth={2} /> : <Sun size={16} strokeWidth={2} />}
      </button>
    </header>
  );
}
