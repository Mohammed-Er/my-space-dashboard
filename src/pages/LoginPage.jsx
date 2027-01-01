import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { ThemeToggle } from '../components/layout/ThemeToggle';
import { useAuth } from '../hooks/useAuth';

export function LoginPage({ theme, onThemeChange }) {
  const { user, loading, isConfigured, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const from = location.state?.from?.pathname || '/';

  if (!loading && user) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    const { error } = await signIn({ email: trimmedEmail, password });
    setSubmitting(false);

    if (error) {
      setErrorMessage(error.message || 'Unable to sign in. Please check your credentials.');
      return;
    }

    navigate(from, { replace: true });
  };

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

        {!isConfigured && (
          <div className="notice-box" style={{ marginBottom: '16px' }}>
            Supabase environment variables are missing. Add{' '}
            <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env.local</code>.
          </div>
        )}

        {errorMessage && (
          <div className="error-box" role="alert" style={{ marginBottom: '16px' }}>
            {errorMessage}
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={!isConfigured || submitting}
              required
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
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={!isConfigured || submitting}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={!isConfigured || submitting}
          >
            <Lock size={15} />
            <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
          </button>
        </form>

        <div className="login-footer">
          <span>Private access only</span>
          <ThemeToggle theme={theme} onChange={onThemeChange} />
        </div>
      </div>
    </div>
  );
}
