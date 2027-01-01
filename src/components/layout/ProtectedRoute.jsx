import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export function ProtectedRoute({ children }) {
  const { user, loading, isConfigured } = useAuth();
  const location = useLocation();

  if (!isConfigured) {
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
              <p className="card-body">Configuration required</p>
            </div>
          </div>
          <p className="card-body">
            Add <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> to your local <code>.env.local</code>{' '}
            file and restart the dev server.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="login-page">
        <div className="card login-card" role="status" aria-live="polite">
          <p className="card-body" style={{ textAlign: 'center' }}>
            Checking your session...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
