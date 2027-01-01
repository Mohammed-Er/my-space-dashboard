import { useState } from 'react';
import {
  Archive,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { formatShortDate } from '../../lib/dates';
import {
  OPPORTUNITY_STATUSES,
  computeChecklistProgress,
  createChecklistItem,
  formatOpportunityType,
  getSafeExternalUrl,
  isDeadlinePast,
  normalizeChecklist,
} from './opportunityUtils';

export function OpportunityCard({
  opportunity,
  todayString,
  isExpanded,
  busy,
  onToggleExpand,
  onStatusChange,
  onUpdateChecklist,
  onEdit,
  onArchive,
  onDelete,
}) {
  const [newItemText, setNewItemText] = useState('');

  const checklist = normalizeChecklist(opportunity.requirements_checklist);
  const progress = computeChecklistProgress(checklist);
  const safeUrl = getSafeExternalUrl(opportunity.official_url);
  const pastDeadline =
    isDeadlinePast(opportunity.deadline, todayString) &&
    !['submitted', 'accepted', 'rejected', 'closed'].includes(opportunity.status);

  const handleAddChecklistItem = async (event) => {
    event.preventDefault();
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    const nextList = [...checklist, createChecklistItem(trimmed)];
    const result = await onUpdateChecklist(opportunity.id, nextList);
    if (!result?.error) {
      setNewItemText('');
    }
  };

  const handleToggleItem = (itemId) => {
    const nextList = checklist.map((item) =>
      item.id === itemId ? { ...item, is_completed: !item.is_completed } : item,
    );
    onUpdateChecklist(opportunity.id, nextList);
  };

  const handleDeleteItem = (itemId) => {
    const nextList = checklist.filter((item) => item.id !== itemId);
    onUpdateChecklist(opportunity.id, nextList);
  };

  return (
    <article className="card opp-card">
      <div className="project-card-top">
        <div className="opp-title-block">
          <div className="project-name-row">
            <h2 className="card-title">{opportunity.name}</h2>
            <span className="opp-type-badge">
              {formatOpportunityType(opportunity.opportunity_type)}
            </span>
          </div>
          {opportunity.organization && (
            <p className="opp-org">{opportunity.organization}</p>
          )}
        </div>

        <div className="opp-header-right">
          <select
            className="input opp-status-select"
            value={opportunity.status}
            disabled={busy}
            aria-label={`Status for ${opportunity.name}`}
            onChange={(event) => onStatusChange(opportunity.id, event.target.value)}
          >
            {OPPORTUNITY_STATUSES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="row-actions">
            <button
              type="button"
              className="row-icon-btn"
              onClick={() => onToggleExpand(opportunity.id)}
              aria-expanded={isExpanded}
              aria-label={isExpanded ? `Collapse ${opportunity.name}` : `Expand ${opportunity.name}`}
              title={isExpanded ? 'Collapse details' : 'View checklist & notes'}
            >
              {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
            <button
              type="button"
              className="row-icon-btn"
              onClick={() => onEdit(opportunity)}
              aria-label={`Edit ${opportunity.name}`}
              title="Edit"
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              className="row-icon-btn"
              onClick={() => onArchive(opportunity)}
              aria-label={`Archive ${opportunity.name}`}
              title="Archive"
            >
              <Archive size={14} />
            </button>
            <button
              type="button"
              className="row-icon-btn danger"
              onClick={() => onDelete(opportunity)}
              aria-label={`Delete ${opportunity.name}`}
              title="Delete"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="project-meta-row">
        {opportunity.deadline ? (
          <span className={`task-meta-item tabular-nums${pastDeadline ? ' overdue' : ''}`}>
            <Calendar size={12} />
            <span>
              Due {formatShortDate(opportunity.deadline)}
              {pastDeadline ? ' · Past' : ''}
            </span>
          </span>
        ) : (
          <span className="task-meta-item muted">No deadline</span>
        )}

        {safeUrl && (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="opp-link"
          >
            <ExternalLink size={12} />
            <span>Application link</span>
          </a>
        )}

        <span className="project-progress-text tabular-nums">
          {progress.total === 0
            ? 'No checklist items'
            : `${progress.completed} / ${progress.total} requirements (${progress.percent}%)`}
        </span>
      </div>

      {opportunity.next_action && (
        <div className="opp-next-action">
          <span className="opp-next-label">Next:</span> {opportunity.next_action}
        </div>
      )}

      {progress.total > 0 && (
        <div
          className="progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
          aria-label={`${opportunity.name} checklist progress`}
        >
          <div className="progress-fill" style={{ width: `${progress.percent}%` }} />
        </div>
      )}

      {isExpanded && (
        <div className="project-details">
          <div className="project-subsection">
            <div className="project-subhead">
              Requirements Checklist ({progress.completed}/{progress.total})
            </div>

            {checklist.length > 0 && (
              <div className="project-item-list">
                {checklist.map((item) => (
                  <div key={item.id} className="project-item-row">
                    <button
                      type="button"
                      className={`habit-check-btn${item.is_completed ? ' checked' : ''}`}
                      onClick={() => handleToggleItem(item.id)}
                      disabled={busy}
                      aria-pressed={item.is_completed}
                      aria-label={`Toggle requirement "${item.text}"`}
                    >
                      {item.is_completed && <Check size={14} strokeWidth={2.6} />}
                    </button>
                    <span
                      className={`project-item-title${item.is_completed ? ' done' : ''}`}
                      style={{ flex: 1 }}
                    >
                      {item.text}
                    </span>
                    <button
                      type="button"
                      className="row-icon-btn danger"
                      onClick={() => handleDeleteItem(item.id)}
                      disabled={busy}
                      aria-label={`Remove requirement ${item.text}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form className="inline-add-form" onSubmit={handleAddChecklistItem}>
              <input
                type="text"
                className="input"
                placeholder="Add a requirement..."
                value={newItemText}
                onChange={(event) => setNewItemText(event.target.value)}
                aria-label={`New requirement for ${opportunity.name}`}
              />
              <button type="submit" className="btn" disabled={busy || !newItemText.trim()}>
                <Plus size={14} />
                <span>Add</span>
              </button>
            </form>
          </div>

          {opportunity.notes && (
            <div className="project-notes-box">
              <div className="project-subhead">Notes</div>
              <p className="project-notes-text">{opportunity.notes}</p>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
