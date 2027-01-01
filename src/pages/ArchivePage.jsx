import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/shared/ConfirmDialog';
import { notifyProjectsChanged } from '../services/projects';
import {
  listArchivedRecords,
  permanentlyDeleteRecord,
  restoreRecord,
} from '../services/archive';

export function ArchivePage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [busyKey, setBusyKey] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadArchive = useCallback(async () => {
    setError('');
    const { data, error: err } = await listArchivedRecords();
    if (err) setError(err.message || 'Failed to load archive.');
    else setItems(data);
  }, []);

  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      await loadArchive();
      if (active) setLoading(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [loadArchive]);

  const handleRestore = async (item) => {
    setError('');
    setBusyKey(`${item.table}:${item.id}`);
    const { error: err } = await restoreRecord(item.table, item.id);
    setBusyKey(null);
    if (err) {
      setError(err.message || 'Could not restore item.');
      return;
    }
    setItems((prev) => prev.filter((x) => !(x.table === item.table && x.id === item.id)));
    if (item.table === 'projects') notifyProjectsChanged();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    setDeleting(true);
    const { error: err } = await permanentlyDeleteRecord(deleteTarget.table, deleteTarget.id);
    setDeleting(false);
    if (err) {
      setError(err.message || 'Could not delete item.');
      return;
    }
    setItems((prev) =>
      prev.filter((x) => !(x.table === deleteTarget.table && x.id === deleteTarget.id)),
    );
    setDeleteTarget(null);
  };

  const visibleItems = filter === 'all' ? items : items.filter((i) => i.typeKey === filter);

  return (
    <div className="opp-stack">
      <PageHeader
        title="Archive"
        subtitle="Review, restore, or permanently remove archived items."
      />

      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}

      <div className="segmented-tabs" role="group" aria-label="Filter archived items" style={{ alignSelf: 'flex-start', flexWrap: 'wrap' }}>
        {[
          { key: 'all', label: `All (${items.length})` },
          { key: 'habits', label: 'Habits' },
          { key: 'tasks', label: 'Tasks' },
          { key: 'projects', label: 'Projects' },
          { key: 'opportunities', label: 'Opportunities' },
          { key: 'skills', label: 'Skills' },
          { key: 'notes', label: 'Notes' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`segmented-tab${filter === tab.key ? ' active' : ''}`}
            onClick={() => setFilter(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Card>
        {loading ? (
          <p className="card-body">Loading archive...</p>
        ) : visibleItems.length === 0 ? (
          <EmptyState
            message="Your archive is empty."
            hint="Archived habits, tasks, projects, opportunities, skills, and notes appear here."
          />
        ) : (
          <div className="task-list">
            {visibleItems.map((item) => {
              const key = `${item.table}:${item.id}`;
              return (
                <div key={key} className="project-item-row">
                  <div className="project-item-main">
                    <span className="project-item-title">{item.title}</span>
                    <span className="opp-type-badge">{item.typeLabel}</span>
                  </div>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn"
                      style={{ padding: '4px 10px', fontSize: '12px' }}
                      disabled={busyKey === key}
                      onClick={() => handleRestore(item)}
                    >
                      <RotateCcw size={13} />
                      <span>Restore</span>
                    </button>
                    <button
                      type="button"
                      className="row-icon-btn danger"
                      disabled={busyKey === key}
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete ${item.title} permanently`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete permanently"
        message={deleteTarget ? `Permanently delete "${deleteTarget.title}"? This cannot be undone.` : ''}
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
