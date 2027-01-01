import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { SKILL_STATUS_OPTIONS } from './skillUtils';

export function SkillFormModal({ editingSkill, onClose, onSubmit }) {
  const [name, setName] = useState(editingSkill?.name || '');
  const [description, setDescription] = useState(editingSkill?.description || '');
  const [learningGoal, setLearningGoal] = useState(editingSkill?.learning_goal || '');
  const [status, setStatus] = useState(editingSkill?.status || 'learning');
  const [notes, setNotes] = useState(editingSkill?.notes || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Please enter a skill name.');
      return;
    }

    setSaving(true);
    const result = await onSubmit({
      name: name.trim(),
      description: description.trim() || null,
      learningGoal: learningGoal.trim() || null,
      status,
      notes: notes.trim() || null,
    });
    setSaving(false);

    if (result?.error) {
      setError(result.error.message || 'Could not save skill.');
      return;
    }
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="card modal-card" role="dialog" aria-modal="true" aria-labelledby="skill-modal-title">
        <div className="modal-header">
          <h2 id="skill-modal-title" className="card-title">
            {editingSkill ? 'Edit skill' : 'New skill'}
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <X size={16} />
          </button>
        </div>

        {error && (
          <div className="error-box" role="alert" style={{ marginBottom: '14px' }}>
            {error}
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-row-2">
            <div className="field">
              <label htmlFor="skill-name">Skill name</label>
              <input
                id="skill-name"
                className="input"
                type="text"
                placeholder="e.g., PostgreSQL Fundamentals"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                required
              />
            </div>

            <div className="field">
              <label htmlFor="skill-status">Status</label>
              <select
                id="skill-status"
                className="input"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {SKILL_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="skill-desc">Short description</label>
            <input
              id="skill-desc"
              className="input"
              type="text"
              placeholder="Brief summary of what you are learning"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="skill-goal">Learning objective</label>
            <input
              id="skill-goal"
              className="input"
              type="text"
              placeholder="e.g., Design secure relational schemas independently"
              value={learningGoal}
              onChange={(e) => setLearningGoal(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="skill-notes">Notes (optional)</label>
            <textarea
              id="skill-notes"
              className="input task-textarea"
              rows={3}
              placeholder="Optional study notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingSkill ? 'Save changes' : 'Add skill'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
