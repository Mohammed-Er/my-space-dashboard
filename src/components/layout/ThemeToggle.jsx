import { Moon, Sun } from 'lucide-react';

export function ThemeToggle({ theme, onChange }) {
  return (
    <div className="theme-toggle" role="group" aria-label="Color theme">
      <button
        type="button"
        className={`theme-toggle-btn${theme === 'light' ? ' active' : ''}`}
        onClick={() => onChange('light')}
        aria-label="Light theme"
        aria-pressed={theme === 'light'}
        title="Light theme"
      >
        <Sun size={14} strokeWidth={2} />
      </button>
      <button
        type="button"
        className={`theme-toggle-btn${theme === 'dark' ? ' active' : ''}`}
        onClick={() => onChange('dark')}
        aria-label="Dark theme"
        aria-pressed={theme === 'dark'}
        title="Dark theme"
      >
        <Moon size={14} strokeWidth={2} />
      </button>
    </div>
  );
}
