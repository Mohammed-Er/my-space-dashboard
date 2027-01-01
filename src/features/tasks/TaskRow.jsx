import { Archive, Calendar, Check, Clock, Flag, Pencil, Trash2 } from 'lucide-react';
import { formatShortDate, formatTimeLabel } from '../../lib/dates';
import { formatPriorityLabel, isTaskOverdue } from './taskUtils';

export function TaskRow({
  task,
  todayString,
  category,
  project,
  pending,
  onToggleDone,
  onEdit,
  onArchive,
  onDelete,
}) {
  const isDone = task.status === 'done';
  const overdue = isTaskOverdue(task, todayString);

  return (
    <div className={`task-row${isDone ? ' done' : ''}`}>
      <button
        type="button"
        className={`habit-check-btn${isDone ? ' checked' : ''}`}
        onClick={() => onToggleDone(task, isDone ? 'todo' : 'done')}
        disabled={pending}
        aria-pressed={isDone}
        aria-label={
          isDone ? `Mark "${task.title}" incomplete` : `Mark "${task.title}" complete`
        }
      >
        {isDone && <Check size={14} strokeWidth={2.6} />}
      </button>

      <div className="task-main">
        <div className="task-title-line">
          <span className={`task-title${isDone ? ' done' : ''}`}>{task.title}</span>
          {task.is_milestone && <span className="task-badge milestone">Milestone</span>}
          {task.status === 'in_progress' && (
            <span className="task-badge in-progress">In progress</span>
          )}
        </div>

        {task.description && <p className="task-desc">{task.description}</p>}

        <div className="task-meta">
          {task.due_date ? (
            <span className={`task-meta-item tabular-nums${overdue ? ' overdue' : ''}`}>
              <Calendar size={12} />
              <span>
                {task.due_date === todayString
                  ? 'Today'
                  : formatShortDate(task.due_date)}
                {overdue ? ' · Overdue' : ''}
              </span>
            </span>
          ) : (
            <span className="task-meta-item muted">No due date</span>
          )}

          {task.due_time && (
            <span className="task-meta-item tabular-nums">
              <Clock size={12} />
              <span>{formatTimeLabel(task.due_time)}</span>
            </span>
          )}

          <span className={`priority-chip priority-${task.priority}`}>
            <Flag size={11} />
            <span>{formatPriorityLabel(task.priority)}</span>
          </span>

          {category && (
            <span className="habit-cat-chip">
              <span
                className="category-dot"
                style={{ backgroundColor: category.color || '#8a857d' }}
                aria-hidden="true"
              />
              {category.name}
            </span>
          )}

          {project && (
            <span className="habit-cat-chip">
              <span
                className="category-dot"
                style={{ backgroundColor: project.color || '#f36b16' }}
                aria-hidden="true"
              />
              {project.name}
            </span>
          )}
        </div>
      </div>

      <div className="row-actions">
        <button
          type="button"
          className="row-icon-btn"
          onClick={() => onEdit(task)}
          aria-label={`Edit ${task.title}`}
          title="Edit"
        >
          <Pencil size={14} />
        </button>
        <button
          type="button"
          className="row-icon-btn"
          onClick={() => onArchive(task)}
          aria-label={`Archive ${task.title}`}
          title="Archive"
        >
          <Archive size={14} />
        </button>
        <button
          type="button"
          className="row-icon-btn danger"
          onClick={() => onDelete(task)}
          aria-label={`Delete ${task.title}`}
          title="Delete"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
