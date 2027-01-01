import { useState } from 'react';
import {
  Archive,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Flag,
  Link2,
  Pencil,
  Plus,
  Trash2,
  Unlink,
} from 'lucide-react';
import { formatShortDate } from '../../lib/dates';
import { computeProjectProgress, formatProjectStatusLabel } from './projectUtils';

export function ProjectCard({
  project,
  projectTasks,
  unlinkedTasks,
  isExpanded,
  pendingTaskId,
  onToggleExpand,
  onEditProject,
  onArchiveProject,
  onDeleteProject,
  onToggleTaskStatus,
  onQuickAddItem,
  onLinkTask,
  onUnlinkTask,
  onDeleteTask,
}) {
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDate, setNewMilestoneDate] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [selectedLinkTaskId, setSelectedLinkTaskId] = useState('');
  const [busyAdd, setBusyAdd] = useState(false);

  const progress = computeProjectProgress(projectTasks, project.id);
  const milestones = projectTasks.filter((task) => task.is_milestone);
  const regularTasks = projectTasks.filter((task) => !task.is_milestone);

  const handleAddMilestone = async (event) => {
    event.preventDefault();
    const title = newMilestoneTitle.trim();
    if (!title) return;
    setBusyAdd(true);
    const result = await onQuickAddItem({
      projectId: project.id,
      title,
      dueDate: newMilestoneDate || null,
      isMilestone: true,
    });
    setBusyAdd(false);
    if (!result?.error) {
      setNewMilestoneTitle('');
      setNewMilestoneDate('');
    }
  };

  const handleAddTask = async (event) => {
    event.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    setBusyAdd(true);
    const result = await onQuickAddItem({
      projectId: project.id,
      title,
      isMilestone: false,
    });
    setBusyAdd(false);
    if (!result?.error) {
      setNewTaskTitle('');
    }
  };

  const handleLinkSubmit = async () => {
    if (!selectedLinkTaskId) return;
    setBusyAdd(true);
    const result = await onLinkTask(selectedLinkTaskId, project.id);
    setBusyAdd(false);
    if (!result?.error) {
      setSelectedLinkTaskId('');
    }
  };

  return (
    <article className="card project-card">
      <div className="project-card-top">
        <div className="project-card-title-group">
          <span
            className="project-dot"
            style={{ backgroundColor: project.color || '#f36b16' }}
            aria-hidden="true"
          />
          <div style={{ minWidth: 0 }}>
            <div className="project-name-row">
              <h2 className="card-title">{project.name}</h2>
              <span className={`project-status-badge status-${project.status}`}>
                {formatProjectStatusLabel(project.status)}
              </span>
            </div>
            {project.description && (
              <p className="project-desc">{project.description}</p>
            )}
          </div>
        </div>

        <div className="row-actions">
          <button
            type="button"
            className="row-icon-btn"
            onClick={() => onToggleExpand(project.id)}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? `Collapse ${project.name}` : `Expand ${project.name}`}
            title={isExpanded ? 'Collapse details' : 'View details'}
          >
            {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          <button
            type="button"
            className="row-icon-btn"
            onClick={() => onEditProject(project)}
            aria-label={`Edit ${project.name}`}
            title="Edit"
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            className="row-icon-btn"
            onClick={() => onArchiveProject(project)}
            aria-label={`Archive ${project.name}`}
            title="Archive"
          >
            <Archive size={14} />
          </button>
          <button
            type="button"
            className="row-icon-btn danger"
            onClick={() => onDeleteProject(project)}
            aria-label={`Delete ${project.name}`}
            title="Delete"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="project-meta-row">
        {(project.start_date || project.deadline) && (
          <span className="task-meta-item tabular-nums">
            <Calendar size={12} />
            <span>
              {project.start_date ? formatShortDate(project.start_date) : 'No start'}
              {' → '}
              {project.deadline ? formatShortDate(project.deadline) : 'No deadline'}
            </span>
          </span>
        )}
        <span className="project-progress-text tabular-nums">
          {progress.total === 0
            ? 'No tasks or milestones yet'
            : `${progress.completed} / ${progress.total} done (${progress.percent}%)`}
        </span>
        {progress.milestoneCount > 0 && (
          <span className="task-meta-item muted tabular-nums">
            <Flag size={11} />
            <span>
              {progress.milestoneCompleted}/{progress.milestoneCount} milestones
            </span>
          </span>
        )}
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent}
        aria-label={`${project.name} progress`}
      >
        <div
          className="progress-fill"
          style={{
            width: `${progress.percent}%`,
            backgroundColor: project.color || 'var(--accent)',
          }}
        />
      </div>

      {isExpanded && (
        <div className="project-details">
          {project.notes && (
            <div className="project-notes-box">
              <div className="project-subhead">Notes</div>
              <p className="project-notes-text">{project.notes}</p>
            </div>
          )}

          {/* Milestones (tasks.is_milestone = true) */}
          <div className="project-subsection">
            <div className="project-subhead">
              Milestones ({progress.milestoneCompleted}/{progress.milestoneCount})
            </div>

            {milestones.length > 0 && (
              <div className="project-item-list">
                {milestones.map((item) => {
                  const isDone = item.status === 'done';
                  return (
                    <div key={item.id} className="project-item-row">
                      <button
                        type="button"
                        className={`habit-check-btn${isDone ? ' checked' : ''}`}
                        onClick={() => onToggleTaskStatus(item, isDone ? 'todo' : 'done')}
                        disabled={pendingTaskId === item.id}
                        aria-pressed={isDone}
                        aria-label={`Toggle milestone "${item.title}"`}
                      >
                        {isDone && <Check size={14} strokeWidth={2.6} />}
                      </button>
                      <div className="project-item-main">
                        <span className={`project-item-title${isDone ? ' done' : ''}`}>
                          {item.title}
                        </span>
                        {item.due_date && (
                          <span className="project-item-date tabular-nums">
                            {formatShortDate(item.due_date)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="row-icon-btn danger"
                        onClick={() => onDeleteTask(item)}
                        aria-label={`Delete milestone ${item.title}`}
                        title="Delete milestone"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <form className="inline-add-form" onSubmit={handleAddMilestone}>
              <input
                type="text"
                className="input"
                placeholder="Add a milestone..."
                value={newMilestoneTitle}
                onChange={(event) => setNewMilestoneTitle(event.target.value)}
                aria-label={`New milestone for ${project.name}`}
              />
              <input
                type="date"
                className="input inline-date-input tabular-nums"
                value={newMilestoneDate}
                onChange={(event) => setNewMilestoneDate(event.target.value)}
                aria-label="Milestone due date"
              />
              <button type="submit" className="btn" disabled={busyAdd || !newMilestoneTitle.trim()}>
                <Plus size={14} />
                <span>Add</span>
              </button>
            </form>
          </div>

          {/* Regular Project Tasks */}
          <div className="project-subsection">
            <div className="project-subhead">
              Tasks ({progress.taskCompleted}/{progress.taskCount})
            </div>

            {regularTasks.length > 0 && (
              <div className="project-item-list">
                {regularTasks.map((item) => {
                  const isDone = item.status === 'done';
                  return (
                    <div key={item.id} className="project-item-row">
                      <button
                        type="button"
                        className={`habit-check-btn${isDone ? ' checked' : ''}`}
                        onClick={() => onToggleTaskStatus(item, isDone ? 'todo' : 'done')}
                        disabled={pendingTaskId === item.id}
                        aria-pressed={isDone}
                        aria-label={`Toggle task "${item.title}"`}
                      >
                        {isDone && <Check size={14} strokeWidth={2.6} />}
                      </button>
                      <div className="project-item-main">
                        <span className={`project-item-title${isDone ? ' done' : ''}`}>
                          {item.title}
                        </span>
                        {item.due_date && (
                          <span className="project-item-date tabular-nums">
                            {formatShortDate(item.due_date)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="row-icon-btn"
                        onClick={() => onUnlinkTask(item.id)}
                        disabled={pendingTaskId === item.id}
                        aria-label={`Unlink ${item.title} from project`}
                        title="Unlink from project"
                      >
                        <Unlink size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <form className="inline-add-form" onSubmit={handleAddTask}>
              <input
                type="text"
                className="input"
                placeholder="Add a project task..."
                value={newTaskTitle}
                onChange={(event) => setNewTaskTitle(event.target.value)}
                aria-label={`New task for ${project.name}`}
              />
              <button type="submit" className="btn" disabled={busyAdd || !newTaskTitle.trim()}>
                <Plus size={14} />
                <span>Add</span>
              </button>
            </form>

            {unlinkedTasks.length > 0 && (
              <div className="inline-add-form" style={{ marginTop: '6px' }}>
                <select
                  className="input"
                  value={selectedLinkTaskId}
                  onChange={(event) => setSelectedLinkTaskId(event.target.value)}
                  aria-label={`Link existing task to ${project.name}`}
                >
                  <option value="">Link an existing task...</option>
                  {unlinkedTasks.map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn"
                  onClick={handleLinkSubmit}
                  disabled={busyAdd || !selectedLinkTaskId}
                >
                  <Link2 size={14} />
                  <span>Link</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
