import { useState } from 'react';
import {
  Archive,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { getSafeExternalUrl, isValidHttpUrl } from '../opportunities/opportunityUtils';
import {
  SKILL_STATUS_OPTIONS,
  computeSkillProgress,
  makeItemId,
  normalizeResourceLinks,
  normalizeSkillMilestones,
} from './skillUtils';

export function SkillCard({
  skill,
  isExpanded,
  busy,
  onToggleExpand,
  onUpdate,
  onEdit,
  onArchive,
  onDelete,
}) {
  const [newMilestone, setNewMilestone] = useState('');
  const [editingMsId, setEditingMsId] = useState(null);
  const [editingMsTitle, setEditingMsTitle] = useState('');

  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [editingLinkId, setEditingLinkId] = useState(null);
  const [editingLinkTitle, setEditingLinkTitle] = useState('');
  const [editingLinkUrl, setEditingLinkUrl] = useState('');
  const [linkError, setLinkError] = useState('');

  const milestones = normalizeSkillMilestones(skill.milestones);
  const links = normalizeResourceLinks(skill.resource_links);
  const progress = computeSkillProgress(milestones);

  const handleAddMilestone = async (e) => {
    e.preventDefault();
    const title = newMilestone.trim();
    if (!title) return;
    const next = [...milestones, { id: makeItemId('ms'), title, is_completed: false }];
    const res = await onUpdate(skill.id, { milestones: next });
    if (!res?.error) setNewMilestone('');
  };

  const handleToggleMilestone = (id) => {
    const next = milestones.map((m) =>
      m.id === id ? { ...m, is_completed: !m.is_completed } : m,
    );
    onUpdate(skill.id, { milestones: next });
  };

  const handleSaveMilestoneEdit = async (id) => {
    const title = editingMsTitle.trim();
    if (!title) return;
    const next = milestones.map((m) => (m.id === id ? { ...m, title } : m));
    const res = await onUpdate(skill.id, { milestones: next });
    if (!res?.error) setEditingMsId(null);
  };

  const handleRemoveMilestone = (id) => {
    const next = milestones.filter((m) => m.id !== id);
    onUpdate(skill.id, { milestones: next });
  };

  const handleAddLink = async (e) => {
    e.preventDefault();
    setLinkError('');
    const url = newLinkUrl.trim();
    if (!url || !isValidHttpUrl(url)) {
      setLinkError('Resource URL must start with http:// or https://');
      return;
    }
    const title = newLinkTitle.trim() || url;
    const next = [...links, { id: makeItemId('lnk'), title, url }];
    const res = await onUpdate(skill.id, { resourceLinks: next });
    if (!res?.error) {
      setNewLinkTitle('');
      setNewLinkUrl('');
    }
  };

  const handleSaveLinkEdit = async (id) => {
    setLinkError('');
    const url = editingLinkUrl.trim();
    if (!url || !isValidHttpUrl(url)) {
      setLinkError('Resource URL must start with http:// or https://');
      return;
    }
    const title = editingLinkTitle.trim() || url;
    const next = links.map((l) => (l.id === id ? { ...l, title, url } : l));
    const res = await onUpdate(skill.id, { resourceLinks: next });
    if (!res?.error) setEditingLinkId(null);
  };

  const handleRemoveLink = (id) => {
    const next = links.filter((l) => l.id !== id);
    onUpdate(skill.id, { resourceLinks: next });
  };

  return (
    <article className="card skill-card">
      <div className="project-card-top">
        <div style={{ minWidth: 0 }}>
          <h2 className="card-title">{skill.name}</h2>
          {skill.description && <p className="project-desc">{skill.description}</p>}
        </div>

        <div className="opp-header-right">
          <select
            className="input opp-status-select"
            value={skill.status}
            disabled={busy}
            aria-label={`Status for ${skill.name}`}
            onChange={(e) => onUpdate(skill.id, { status: e.target.value })}
          >
            {SKILL_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="row-actions">
            <button
              type="button"
              className="row-icon-btn"
              onClick={() => onToggleExpand(skill.id)}
              aria-expanded={isExpanded}
              aria-label={isExpanded ? `Collapse ${skill.name}` : `Expand ${skill.name}`}
            >
              {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
            <button type="button" className="row-icon-btn" onClick={() => onEdit(skill)} aria-label={`Edit ${skill.name}`}>
              <Pencil size={14} />
            </button>
            <button type="button" className="row-icon-btn" onClick={() => onArchive(skill)} aria-label={`Archive ${skill.name}`}>
              <Archive size={14} />
            </button>
            <button type="button" className="row-icon-btn danger" onClick={() => onDelete(skill)} aria-label={`Delete ${skill.name}`}>
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>

      {skill.learning_goal && (
        <div className="opp-next-action">
          <span className="opp-next-label">Objective:</span> {skill.learning_goal}
        </div>
      )}

      <div className="project-meta-row">
        <span className="project-progress-text tabular-nums">
          {progress.total === 0
            ? 'No milestones yet'
            : `${progress.completed} / ${progress.total} milestones (${progress.percent}%)`}
        </span>
        {links.length > 0 && (
          <span className="task-meta-item muted tabular-nums">
            {links.length} link{links.length === 1 ? '' : 's'}
          </span>
        )}
      </div>

      {progress.total > 0 && (
        <div className="progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent}>
          <div className="progress-fill" style={{ width: `${progress.percent}%` }} />
        </div>
      )}

      {isExpanded && (
        <div className="project-details">
          {/* Milestones */}
          <div className="project-subsection">
            <div className="project-subhead">
              Milestones ({progress.completed}/{progress.total})
            </div>

            {milestones.length > 0 && (
              <div className="project-item-list">
                {milestones.map((ms) => (
                  <div key={ms.id} className="project-item-row">
                    {editingMsId === ms.id ? (
                      <div className="category-edit-row">
                        <input
                          type="text"
                          className="input"
                          value={editingMsTitle}
                          onChange={(e) => setEditingMsTitle(e.target.value)}
                          aria-label="Edit milestone title"
                        />
                        <button type="button" className="row-icon-btn" onClick={() => handleSaveMilestoneEdit(ms.id)} disabled={busy}>
                          <Check size={14} />
                        </button>
                        <button type="button" className="row-icon-btn" onClick={() => setEditingMsId(null)}>
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          className={`habit-check-btn${ms.is_completed ? ' checked' : ''}`}
                          onClick={() => handleToggleMilestone(ms.id)}
                          disabled={busy}
                          aria-pressed={ms.is_completed}
                        >
                          {ms.is_completed && <Check size={14} strokeWidth={2.6} />}
                        </button>
                        <span className={`project-item-title${ms.is_completed ? ' done' : ''}`} style={{ flex: 1 }}>
                          {ms.title}
                        </span>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="row-icon-btn"
                            onClick={() => {
                              setEditingMsId(ms.id);
                              setEditingMsTitle(ms.title);
                            }}
                            aria-label={`Edit milestone ${ms.title}`}
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            className="row-icon-btn danger"
                            onClick={() => handleRemoveMilestone(ms.id)}
                            disabled={busy}
                            aria-label={`Remove milestone ${ms.title}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}

            <form className="inline-add-form" onSubmit={handleAddMilestone}>
              <input
                type="text"
                className="input"
                placeholder="Add a learning milestone..."
                value={newMilestone}
                onChange={(e) => setNewMilestone(e.target.value)}
              />
              <button type="submit" className="btn" disabled={busy || !newMilestone.trim()}>
                <Plus size={14} />
                <span>Add</span>
              </button>
            </form>
          </div>

          {/* Resource Links */}
          <div className="project-subsection">
            <div className="project-subhead">Resource Links ({links.length})</div>

            {linkError && (
              <div className="error-box" role="alert">
                {linkError}
              </div>
            )}

            {links.length > 0 && (
              <div className="project-item-list">
                {links.map((lnk) => {
                  const safeUrl = getSafeExternalUrl(lnk.url);
                  return (
                    <div key={lnk.id} className="project-item-row">
                      {editingLinkId === lnk.id ? (
                        <div className="category-edit-row">
                          <input
                            type="text"
                            className="input"
                            placeholder="Title"
                            value={editingLinkTitle}
                            onChange={(e) => setEditingLinkTitle(e.target.value)}
                          />
                          <input
                            type="url"
                            className="input"
                            placeholder="https://..."
                            value={editingLinkUrl}
                            onChange={(e) => setEditingLinkUrl(e.target.value)}
                          />
                          <button type="button" className="row-icon-btn" onClick={() => handleSaveLinkEdit(lnk.id)} disabled={busy}>
                            <Check size={14} />
                          </button>
                          <button type="button" className="row-icon-btn" onClick={() => setEditingLinkId(null)}>
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            {safeUrl ? (
                              <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="opp-link">
                                <ExternalLink size={12} />
                                <span>{lnk.title}</span>
                              </a>
                            ) : (
                              <span className="project-item-title">{lnk.title}</span>
                            )}
                          </div>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="row-icon-btn"
                              onClick={() => {
                                setEditingLinkId(lnk.id);
                                setEditingLinkTitle(lnk.title);
                                setEditingLinkUrl(lnk.url);
                                setLinkError('');
                              }}
                              aria-label={`Edit link ${lnk.title}`}
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              className="row-icon-btn danger"
                              onClick={() => handleRemoveLink(lnk.id)}
                              disabled={busy}
                              aria-label={`Remove link ${lnk.title}`}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <form className="inline-add-form" onSubmit={handleAddLink}>
              <input
                type="text"
                className="input"
                placeholder="Link title (optional)"
                value={newLinkTitle}
                onChange={(e) => setNewLinkTitle(e.target.value)}
              />
              <input
                type="url"
                className="input"
                placeholder="https://..."
                value={newLinkUrl}
                onChange={(e) => setNewLinkUrl(e.target.value)}
              />
              <button type="submit" className="btn" disabled={busy || !newLinkUrl.trim()}>
                <Plus size={14} />
                <span>Add</span>
              </button>
            </form>
          </div>

          {skill.notes && (
            <div className="project-notes-box">
              <div className="project-subhead">Notes</div>
              <p className="project-notes-text">{skill.notes}</p>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
