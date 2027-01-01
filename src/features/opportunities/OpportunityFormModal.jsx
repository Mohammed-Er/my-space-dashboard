import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_TYPES,
  isValidHttpUrl,
} from './opportunityUtils';

export function OpportunityFormModal({ editingOpportunity, onClose, onSubmit }) {
  const [name, setName] = useState(editingOpportunity?.name || '');
  const [organization, setOrganization] = useState(editingOpportunity?.organization || '');
  const [opportunityType, setOpportunityType] = useState(
    editingOpportunity?.opportunity_type || 'competition',
  );
  const [officialUrl, setOfficialUrl] = useState(editingOpportunity?.official_url || '');
  const [deadline, setDeadline] = useState(editingOpportunity?.deadline || '');
  const [status, setStatus] = useState(editingOpportunity?.status || 'researching');
  const [nextAction, setNextAction] = useState(editingOpportunity?.next_action || '');
  const [notes, setNotes] = useState(editingOpportunity?.notes || '');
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
      setError('Please enter an opportunity name.');
      return;
    }

    const trimmedUrl = officialUrl.trim();
    if (trimmedUrl && !isValidHttpUrl(trimmedUrl)) {
      setError('Application URL must start with http:// or https://');
      return;
    }

    setSaving(true);
    const result = await onSubmit({
      name: trimmedName,
      organization: organization.trim() || null,
      opportunityType,
      officialUrl: trimmedUrl || null,
      deadline: deadline || null,
      status,
      nextAction: nextAction.trim() || null,
      notes: notes.trim() || null,
    });
    setSaving(false);

    if (result?.error) {
      setError(result.error.message || 'Could not save opportunity. Please try again.');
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
        aria-labelledby="opp-modal-title"
      >
        <div className="modal-header">
          <h2 id="opp-modal-title" className="card-title">
            {editingOpportunity ? 'Edit opportunity' : 'New opportunity'}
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
            <label htmlFor="opp-name">Name</label>
            <input
              id="opp-name"
              className="input"
              type="text"
              placeholder="e.g., Summer Research Fellowship"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="form-row-2">
            <div className="field">
              <label htmlFor="opp-org">Organization</label>
              <input
                id="opp-org"
                className="input"
                type="text"
                placeholder="e.g., Example Foundation"
                value={organization}
                onChange={(event) => setOrganization(event.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="opp-type">Type</label>
              <select
                id="opp-type"
                className="input"
                value={opportunityType}
                onChange={(event) => setOpportunityType(event.target.value)}
              >
                {OPPORTUNITY_TYPES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row-2">
            <div className="field">
              <label htmlFor="opp-deadline">Deadline</label>
              <input
                id="opp-deadline"
                className="input tabular-nums"
                type="date"
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="opp-status">Status</label>
              <select
                id="opp-status"
                className="input"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                {OPPORTUNITY_STATUSES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="opp-url">Application URL</label>
            <input
              id="opp-url"
              className="input"
              type="url"
              placeholder="https://..."
              value={officialUrl}
              onChange={(event) => setOfficialUrl(event.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="opp-next-action">Next action</label>
            <input
              id="opp-next-action"
              className="input"
              type="text"
              placeholder="e.g., Request recommendation letter"
              value={nextAction}
              onChange={(event) => setNextAction(event.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="opp-notes">Notes</label>
            <textarea
              id="opp-notes"
              className="input task-textarea"
              rows={3}
              placeholder="Eligibility details, contacts, or reminders"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingOpportunity ? 'Save changes' : 'Add opportunity'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
