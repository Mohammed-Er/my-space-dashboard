import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { ThemeToggle } from '../components/layout/ThemeToggle';
import { useAuth } from '../hooks/useAuth';

export function SettingsPage({ theme, onThemeChange }) {
  const { user, signOut, settingsError } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  const handleSignOut = async () => {
    setSignOutError('');
    setSigningOut(true);
    const { error } = await signOut();
    setSigningOut(false);
    if (error) {
      setSignOutError(error.message || 'Could not sign out. Please try again.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Appearance, account preferences, custom categories, and data export."
      />

      <div className="placeholder-stack">
        <Card title="Appearance">
          <div className="setting-row">
            <p className="card-body">Switch between light and dark themes.</p>
            <ThemeToggle theme={theme} onChange={onThemeChange} />
          </div>
        </Card>

        <Card title="Account">
          <div className="setting-row">
            <div>
              <p className="card-body">
                Signed in as <strong>{user?.email || 'Unknown user'}</strong>
              </p>
              {settingsError && (
                <p className="empty-state-hint" style={{ marginTop: '6px' }}>
                  Account preferences sync pending: {settingsError}
                </p>
              )}
              {signOutError && (
                <div className="error-box" role="alert" style={{ marginTop: '8px' }}>
                  {signOutError}
                </div>
              )}
            </div>
            <button
              type="button"
              className="btn"
              onClick={handleSignOut}
              disabled={signingOut}
            >
              <LogOut size={15} />
              <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
            </button>
          </div>
        </Card>

        <Card title="Custom Categories">
          <EmptyState
            message="No custom categories yet."
            hint="Create categories for habits, tasks, notes, or general use."
          />
        </Card>

        <Card title="Data Export">
          <EmptyState
            message="No records to export yet."
            hint="Export your data as JSON or CSV once records are stored."
          />
        </Card>
      </div>
    </div>
  );
}
