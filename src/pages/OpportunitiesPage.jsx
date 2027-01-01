import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/shared/ConfirmDialog';
import { OpportunityCard } from '../features/opportunities/OpportunityCard';
import { OpportunityFormModal } from '../features/opportunities/OpportunityFormModal';
import {
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_TYPES,
  filterOpportunities,
} from '../features/opportunities/opportunityUtils';
import { useAuth } from '../hooks/useAuth';
import { getLocalTodayString } from '../lib/dates';
import {
  archiveOpportunity,
  createOpportunity,
  deleteOpportunity,
  listOpportunities,
  updateOpportunity,
} from '../services/opportunities';

export function OpportunitiesPage() {
  const { user } = useAuth();
  const todayString = getLocalTodayString();

  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [busyId, setBusyId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOpp, setEditingOpp] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadOpportunities = useCallback(async () => {
    setError('');
    const { data, error: fetchError } = await listOpportunities();
    if (fetchError) {
      setError(fetchError.message || 'Failed to load opportunities.');
      return;
    }
    setOpportunities(data);
  }, []);

  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      await loadOpportunities();
      if (active) setLoading(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [loadOpportunities]);

  const visibleOpportunities = useMemo(
    () => filterOpportunities(opportunities, { typeFilter, statusFilter }),
    [opportunities, typeFilter, statusFilter],
  );

  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSave = async (payload) => {
    setError('');
    if (editingOpp) {
      const { data, error: updateError } = await updateOpportunity(editingOpp.id, payload);
      if (updateError) return { error: updateError };
      setOpportunities((prev) => prev.map((item) => (item.id === data.id ? data : item)));
      return { data };
    }

    const { data, error: createError } = await createOpportunity({
      userId: user.id,
      ...payload,
    });
    if (createError) return { error: createError };
    setOpportunities((prev) => [data, ...prev]);
    setExpandedIds((prev) => new Set(prev).add(data.id));
    return { data };
  };

  const handleStatusChange = async (id, nextStatus) => {
    setError('');
    setBusyId(id);
    const { data, error: updateError } = await updateOpportunity(id, { status: nextStatus });
    setBusyId(null);
    if (updateError) {
      setError(updateError.message || 'Could not update status.');
      return;
    }
    setOpportunities((prev) => prev.map((item) => (item.id === data.id ? data : item)));
  };

  const handleUpdateChecklist = async (id, requirementsChecklist) => {
    setError('');
    setBusyId(id);
    const { data, error: updateError } = await updateOpportunity(id, {
      requirementsChecklist,
    });
    setBusyId(null);
    if (updateError) {
      setError(updateError.message || 'Could not update checklist.');
      return { error: updateError };
    }
    setOpportunities((prev) => prev.map((item) => (item.id === data.id ? data : item)));
    return { data };
  };

  const handleArchive = async (opportunity) => {
    setError('');
    const { error: archiveError } = await archiveOpportunity(opportunity.id);
    if (archiveError) {
      setError(archiveError.message || 'Could not archive opportunity.');
      return;
    }
    setOpportunities((prev) => prev.filter((item) => item.id !== opportunity.id));
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    setDeleting(true);
    const { error: deleteError } = await deleteOpportunity(deleteTarget.id);
    setDeleting(false);
    if (deleteError) {
      setError(deleteError.message || 'Could not delete opportunity.');
      return;
    }
    setOpportunities((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  return (
    <div className="opp-stack">
      <PageHeader
        title="Opportunities"
        subtitle="Track competitions, scholarships, research programs, internships, and more."
        action={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingOpp(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} />
            <span>New opportunity</span>
          </button>
        }
      />

      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}

      <div className="opp-filters">
        <div className="segmented-tabs" role="group" aria-label="Filter by type">
          <button
            type="button"
            className={`segmented-tab${typeFilter === 'all' ? ' active' : ''}`}
            onClick={() => setTypeFilter('all')}
          >
            All ({opportunities.length})
          </button>
          {OPPORTUNITY_TYPES.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`segmented-tab${typeFilter === opt.value ? ' active' : ''}`}
              onClick={() => setTypeFilter(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <select
          className="input opp-filter-select"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          {OPPORTUNITY_STATUSES.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <Card>
          <p className="card-body">Loading opportunities...</p>
        </Card>
      ) : visibleOpportunities.length === 0 ? (
        <Card>
          <EmptyState
            message={
              opportunities.length === 0
                ? 'No opportunities saved yet.'
                : 'No opportunities match these filters.'
            }
            hint="Track deadlines, application URLs, requirements checklists, and next actions."
          />
          {opportunities.length === 0 && (
            <div style={{ marginTop: '14px' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditingOpp(null);
                  setModalOpen(true);
                }}
              >
                <Plus size={16} />
                <span>Add your first opportunity</span>
              </button>
            </div>
          )}
        </Card>
      ) : (
        <div className="opp-list">
          {visibleOpportunities.map((opportunity) => (
            <OpportunityCard
              key={opportunity.id}
              opportunity={opportunity}
              todayString={todayString}
              isExpanded={expandedIds.has(opportunity.id)}
              busy={busyId === opportunity.id}
              onToggleExpand={toggleExpand}
              onStatusChange={handleStatusChange}
              onUpdateChecklist={handleUpdateChecklist}
              onEdit={(item) => {
                setEditingOpp(item);
                setModalOpen(true);
              }}
              onArchive={handleArchive}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      {modalOpen && (
        <OpportunityFormModal
          key={editingOpp ? editingOpp.id : 'new-opp'}
          editingOpportunity={editingOpp}
          onClose={() => setModalOpen(false)}
          onSubmit={handleSave}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete opportunity"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}"? Use Archive if you prefer to keep a record.`
            : ''
        }
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
