import { Link } from 'react-router-dom';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { ThemeToggle } from '../components/layout/ThemeToggle';

export function SettingsPage({ theme, onThemeChange }) {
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
          <p className="card-body">
            My Space is a private workspace. Sign-in is not yet connected.
          </p>
          <div style={{ marginTop: '12px' }}>
            <Link to="/login" className="btn">
              View Login Screen
            </Link>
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
