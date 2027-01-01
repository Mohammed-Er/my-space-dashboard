import { Archive, Calendar, Check, Pencil, Trash2 } from 'lucide-react';
import { formatShortDate } from '../../lib/dates';

export function GoalRow({ goal, pending, onToggleComplete, onEdit, onArchive, onDelete }) {
  const isDone = Boolean(goal.is_completed);
  const dateLabel =
    goal.start_date === goal.end_date
      ? formatShortDate(goal.start_date)
      : `${formatShortDate(goal.start_date)} – ${formatShortDate(goal.end_date)}`;

  return (
    <div className={`goal-row${isDone ? ' done' : ''}`}>
      <button
        type="button"
        className={`habit-check-btn${isDone ? ' checked' : ''}`}
        onClick={() => onToggleComplete(goal, !isDone)}
        disabled={pending}
        aria-pressed={isDone}
        aria-label={isDone ? `Mark "${goal.title}" incomplete` : `Mark "${goal.title}" complete`}
      >
        {isDone && <Check size={14} strokeWidth={2.6} />}
      </button>

      <div className="goal-main">
        <div className={`goal-title${isDone ? ' done' : ''}`}>{goal.title}</div>
        {goal.description && <p className="task-desc">{goal.description}</p>}
        <div className="goal-meta tabular-nums">
          <Calendar size={12} />
          <span>{dateLabel}</span>
        </div>
      </div>

      <div className="row-actions">
        <button
          type="button"
          className="row-icon-btn"
          onClick={() => onEdit(goal)}
          aria-label={`Edit ${goal.title}`}
          title="Edit"
        >
          <Pencil size={14} />
        </button>
        <button
          type="button"
          className="row-icon-btn"
          onClick={() => onArchive(goal)}
          aria-label={`Archive ${goal.title}`}
          title="Archive"
        >
          <Archive size={14} />
        </button>
        <button
          type="button"
          className="row-icon-btn danger"
          onClick={() => onDelete(goal)}
          aria-label={`Delete ${goal.title}`}
          title="Delete"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
