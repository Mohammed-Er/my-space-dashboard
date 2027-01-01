import { useEffect, useState } from 'react';
import { Download, LogOut, Save } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { ThemeToggle } from '../components/layout/ThemeToggle';
import { useAuth } from '../hooks/useAuth';
import { downloadTextFile, rowsToCsv } from '../lib/export';
import { fetchAllUserDataForExport } from '../services/archive';
import {
  getUserSettings,
  notifySettingsChanged,
  updateUserSettings,
} from '../services/settings';

export function SettingsPage({ theme, onThemeChange }) {
  const { user, signOut } = useAuth();
  const [displayName, setDisplayName] = useState('My Space');
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [timezone, setTimezone] = useState('UTC');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    getUserSettings(user.id).then(({ data, error: err }) => {
      if (!active) return;
      if (err) {
        setError(err.message);
        return;
      }
      if (data) {
        setDisplayName(data.display_name || 'My Space');
        setFocusMinutes(data.pomodoro_focus_minutes ?? 25);
        setBreakMinutes(data.pomodoro_break_minutes ?? 5);
        setTimezone(data.timezone || 'UTC');
      }
    });
    return () => {
      active = false;
    };
  }, [user.id]);

  const handleThemeChange = async (nextTheme) => {
    onThemeChange(nextTheme);
    await updateUserSettings(user.id, { theme: nextTheme });
    notifySettingsChanged();
  };

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    setError('');
    setSaveMessage('');
    setSaving(true);
    const { data, error: err } = await updateUserSettings(user.id, {
      displayName,
      pomodoroFocusMinutes: focusMinutes,
      pomodoroBreakMinutes: breakMinutes,
      timezone,
    });
    setSaving(false);
    if (err) {
      setError(err.message || 'Could not save settings.');
      return;
    }
    setDisplayName(data.display_name);
    setFocusMinutes(data.pomodoro_focus_minutes);
    setBreakMinutes(data.pomodoro_break_minutes);
    setTimezone(data.timezone);
    setSaveMessage('Preferences saved.');
    notifySettingsChanged();
  };

  const handleExportJson = async () => {
    setError('');
    setExporting(true);
    const { data, error: err } = await fetchAllUserDataForExport();
    setExporting(false);
    if (err) {
      setError(err.message || 'Could not export data.');
      return;
    }
    downloadTextFile(
      `my-space-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(data, null, 2),
      'application/json',
    );
  };

  const handleExportCsv = async () => {
    setError('');
    setExporting(true);
    const { data, error: err } = await fetchAllUserDataForExport();
    setExporting(false);
    if (err) {
      setError(err.message || 'Could not export data.');
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    const sections = ['tasks', 'habits', 'habit_logs', 'goals', 'projects', 'opportunities', 'skills', 'notes'];
    const combined = [];
    for (const table of sections) {
      for (const row of data[table] ?? []) {
        combined.push({ table_name: table, ...row });
      }
    }
    downloadTextFile(`my-space-export-${stamp}.csv`, rowsToCsv(combined), 'text/csv;charset=utf-8');
  };

  const handleSignOut = async () => {
    setError('');
    setSigningOut(true);
    const { error: err } = await signOut();
    setSigningOut(false);
    if (err) setError(err.message || 'Could not sign out.');
  };

  return (
    <div className="opp-stack">
      <PageHeader
        title="Settings"
        subtitle="Appearance, account preferences, Pomodoro defaults, and data export."
      />

      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}

      <div className="placeholder-stack">
        <Card title="Appearance">
          <div className="setting-row">
            <p className="card-body">Switch between light and dark themes (synced to your account).</p>
            <ThemeToggle theme={theme} onChange={handleThemeChange} />
          </div>
        </Card>

        <Card title="Preferences">
          <form className="form-stack" onSubmit={handleSavePrefs}>
            <div className="field">
              <label htmlFor="pref-name">Display name</label>
              <input
                id="pref-name"
                className="input"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="pref-focus">Pomodoro focus (min)</label>
                <input
                  id="pref-focus"
                  className="input tabular-nums"
                  type="number"
                  min="1"
                  max="180"
                  value={focusMinutes}
                  onChange={(e) => setFocusMinutes(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="pref-break">Pomodoro break (min)</label>
                <input
                  id="pref-break"
                  className="input tabular-nums"
                  type="number"
                  min="1"
                  max="60"
                  value={breakMinutes}
                  onChange={(e) => setBreakMinutes(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="pref-tz">Timezone</label>
              <input
                id="pref-tz"
                className="input"
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
              />
            </div>

            <div className="setting-row">
              <span className="empty-state-hint">{saveMessage}</span>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={14} />
                <span>{saving ? 'Saving...' : 'Save preferences'}</span>
              </button>
            </div>
          </form>
        </Card>

        <Card title="Data Export">
          <p className="card-body" style={{ marginBottom: '12px' }}>
            Download a personal copy of all your records directly in your browser.
          </p>
          <div className="header-actions">
            <button type="button" className="btn" onClick={handleExportJson} disabled={exporting}>
              <Download size={14} />
              <span>Export JSON</span>
            </button>
            <button type="button" className="btn" onClick={handleExportCsv} disabled={exporting}>
              <Download size={14} />
              <span>Export CSV</span>
            </button>
          </div>
        </Card>

        <Card title="Account">
          <div className="setting-row">
            <p className="card-body">
              Signed in as <strong>{user?.email || 'Unknown user'}</strong>
            </p>
            <button type="button" className="btn" onClick={handleSignOut} disabled={signingOut}>
              <LogOut size={15} />
              <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
