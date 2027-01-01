import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  PROJECT_COLOR_SWATCHES,
  PROJECT_STATUS_OPTIONS,
  isProjectDateRangeValid,
} from './projectUtils';

export function ProjectFormModal({ editingProject, onClose, onSubmit }) {
  const [name, setName] = useState(editingProject?.name || '');
  const [description, setDescription] = useState(editingProject?.description || '');
  const [color, setColor] = useState(editingProject?.color || PROJECT_COLOR_SWATCHES[0]);
  const [startDate, setStartDate] = useState(editingProject?.start_date || '');
  const [deadline, setDeadline] = useState(editingProject?.deadline || '');
  const [status, setStatus] = useState(editingProject?.status || 'active');
  const [notes, setNotes] = useState(editingProject?.notes || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a project name.');
      return;
    }

    if (!isProjectDateRangeValid(startDate, deadline)) {
      setError('Deadline must be on or after the start date.');
      return;
    }

    setSaving(true);
    const result = await onSubmit({
      name: trimmedName,
      description: description.trim() || null,
      color: color || null,
      startDate: startDate || null,
      deadline: deadline || null,
      status,
      notes: notes.trim() || null,
    });
    setSaving(false);

    if (result?.error) {
      setError(result.error.message || 'Could not save project. Please try again.');
      return;
    }

    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="card modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
      >
        <div className="modal-header">
          <h2 id="project-modal-title" className="card-title">
            {editingProject ? 'Edit project' : 'New project'}
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={16} />
          </button>
        </div>

        {error && (
          <div className="error-box" role="alert" style={{ marginBottom: '14px' }}>
            {error}
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="project-name">Project name</label>
            <input
              id="project-name"
              className="input"
              type="text"
              placeholder="e.g., Portfolio Refresh"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="field">
            <label htmlFor="project-description">Description</label>
            <textarea
              id="project-description"
              className="input task-textarea"
              rows={2}
              placeholder="What is this project about?"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div className="form-row-2">
            <div className="field">
              <label htmlFor="project-start">Start date</label>
              <input
                id="project-start"
                className="input tabular-nums"
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="project-deadline">Deadline</label>
              <input
                id="project-deadline"
                className="input tabular-nums"
                type="date"
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="field">
              <label htmlFor="project-status">Status</label>
              <select
                id="project-status"
                className="input"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                {PROJECT_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <span className="field-label">Color</span>
              <div className="swatch-group" style={{ paddingTop: '6px' }} role="group" aria-label="Project color">
                {PROJECT_COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    className={`swatch-btn${color === swatch ? ' active' : ''}`}
                    style={{ backgroundColor: swatch }}
                    onClick={() => setColor(swatch)}
                    aria-label={`Color ${swatch}`}
                    aria-pressed={color === swatch}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="field">
            <label htmlFor="project-notes">Notes</label>
            <textarea
              id="project-notes"
              className="input task-textarea"
              rows={3}
              placeholder="Optional project notes or links"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingProject ? 'Save changes' : 'Create project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
