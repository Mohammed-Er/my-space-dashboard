import { Link } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { ThemeToggle } from '../components/layout/ThemeToggle';

export function LoginPage({ theme, onThemeChange }) {
  return (
    <div className="login-page">
      <div className="card login-card">
        <div className="login-header">
          <div className="sidebar-avatar" aria-hidden="true">
            M
          </div>
          <div>
            <h1 className="page-title" style={{ fontSize: '20px' }}>
              My Space
            </h1>
            <p className="card-body">Private personal workspace</p>
          </div>
        </div>

        <div className="notice-box" style={{ marginBottom: '16px' }}>
          Sign-in will be enabled once your account database is connected. Public
          registration is disabled.
        </div>

        <form
          className="form-stack"
          onSubmit={(event) => {
            event.preventDefault();
          }}
        >
          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              disabled
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              className="input"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              disabled
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled>
            <Lock size={15} />
            <span>Sign in</span>
          </button>
        </form>

        <div className="login-footer">
          <Link
            to="/"
            className="text-link"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
          >
            <ArrowLeft size={14} />
            <span>Back to dashboard</span>
          </Link>
          <ThemeToggle theme={theme} onChange={onThemeChange} />
        </div>
      </div>
    </div>
  );
}
