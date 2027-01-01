import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/shared/ConfirmDialog';
import { SkillCard } from '../features/learning/SkillCard';
import { SkillFormModal } from '../features/learning/SkillFormModal';
import { SKILL_STATUS_OPTIONS } from '../features/learning/skillUtils';
import { useAuth } from '../hooks/useAuth';
import {
  archiveSkill,
  createSkill,
  deleteSkill,
  listSkills,
  updateSkill,
} from '../services/skills';

export function LearningPage() {
  const { user } = useAuth();
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [busyId, setBusyId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadSkills = useCallback(async () => {
    setError('');
    const { data, error: fetchError } = await listSkills();
    if (fetchError) {
      setError(fetchError.message || 'Failed to load skills.');
      return;
    }
    setSkills(data);
  }, []);

  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      await loadSkills();
      if (active) setLoading(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [loadSkills]);

  const visibleSkills = useMemo(() => {
    if (statusFilter === 'all') return skills;
    return skills.filter((s) => s.status === statusFilter);
  }, [skills, statusFilter]);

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
    if (editingSkill) {
      const { data, error: err } = await updateSkill(editingSkill.id, payload);
      if (err) return { error: err };
      setSkills((prev) => prev.map((s) => (s.id === data.id ? data : s)));
      return { data };
    }
    const { data, error: err } = await createSkill({ userId: user.id, ...payload });
    if (err) return { error: err };
    setSkills((prev) => [data, ...prev]);
    setExpandedIds((prev) => new Set(prev).add(data.id));
    return { data };
  };

  const handleInlineUpdate = async (id, updates) => {
    setError('');
    setBusyId(id);
    const { data, error: err } = await updateSkill(id, updates);
    setBusyId(null);
    if (err) {
      setError(err.message || 'Could not update skill.');
      return { error: err };
    }
    setSkills((prev) => prev.map((s) => (s.id === data.id ? data : s)));
    return { data };
  };

  const handleArchive = async (skill) => {
    setError('');
    const { error: err } = await archiveSkill(skill.id);
    if (err) {
      setError(err.message || 'Could not archive skill.');
      return;
    }
    setSkills((prev) => prev.filter((s) => s.id !== skill.id));
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    setDeleting(true);
    const { error: err } = await deleteSkill(deleteTarget.id);
    setDeleting(false);
    if (err) {
      setError(err.message || 'Could not delete skill.');
      return;
    }
    setSkills((prev) => prev.filter((s) => s.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  return (
    <div className="opp-stack">
      <PageHeader
        title="Learning"
        subtitle="Track the skills you are developing, your objectives, milestones, and useful links."
        action={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingSkill(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} />
            <span>New skill</span>
          </button>
        }
      />

      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}

      <div className="segmented-tabs" role="group" aria-label="Filter skills by status" style={{ alignSelf: 'flex-start' }}>
        <button
          type="button"
          className={`segmented-tab${statusFilter === 'all' ? ' active' : ''}`}
          onClick={() => setStatusFilter('all')}
        >
          All ({skills.length})
        </button>
        {SKILL_STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className={`segmented-tab${statusFilter === opt.value ? ' active' : ''}`}
            onClick={() => setStatusFilter(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Card>
          <p className="card-body">Loading skills...</p>
        </Card>
      ) : visibleSkills.length === 0 ? (
        <Card>
          <EmptyState
            message={skills.length === 0 ? 'No skills added yet.' : 'No skills match this status.'}
            hint="Add a skill with learning objectives, inline milestones, and useful resource links."
          />
          {skills.length === 0 && (
            <div style={{ marginTop: '14px' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditingSkill(null);
                  setModalOpen(true);
                }}
              >
                <Plus size={16} />
                <span>Add your first skill</span>
              </button>
            </div>
          )}
        </Card>
      ) : (
        <div className="opp-list">
          {visibleSkills.map((skill) => (
            <SkillCard
              key={skill.id}
              skill={skill}
              isExpanded={expandedIds.has(skill.id)}
              busy={busyId === skill.id}
              onToggleExpand={toggleExpand}
              onUpdate={handleInlineUpdate}
              onEdit={(item) => {
                setEditingSkill(item);
                setModalOpen(true);
              }}
              onArchive={handleArchive}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      {modalOpen && (
        <SkillFormModal
          key={editingSkill ? editingSkill.id : 'new-skill'}
          editingSkill={editingSkill}
          onClose={() => setModalOpen(false)}
          onSubmit={handleSave}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete skill"
        message={deleteTarget ? `Permanently delete "${deleteTarget.name}"?` : ''}
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
