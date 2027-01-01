import { useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  History,
  Pencil,
  Trash2,
} from 'lucide-react';
import { formatShortDate } from '../../lib/dates';
import {
  formatRecurrenceLabel,
  isHabitCompletedOnDate,
  isHabitScheduledOnDate,
} from './habitUtils';

export function RoutineGroupCard({
  group,
  groupIndex,
  groupCount,
  selectedDate,
  recentDates,
  logsMap,
  categoriesById,
  pendingHabitId,
  reordering,
  onToggleCompletion,
  onEditHabit,
  onArchiveHabit,
  onDeleteHabit,
  onMoveHabit,
  onMoveRoutine,
  prevGroupKey,
  nextGroupKey,
}) {
  const [expandedHistoryId, setExpandedHistoryId] = useState(null);

  const scheduledCount = group.habits.filter((habit) =>
    isHabitScheduledOnDate(habit, selectedDate),
  ).length;
  const completedCount = group.habits.filter(
    (habit) =>
      isHabitScheduledOnDate(habit, selectedDate) &&
      isHabitCompletedOnDate(logsMap, habit.id, selectedDate),
  ).length;

  return (
    <section className="card routine-card" aria-label={`${group.label} routine`}>
      <div className="routine-header">
        <div className="routine-title-group">
          <h2 className="card-title">{group.label}</h2>
          <span className="routine-count tabular-nums">
            {completedCount}/{scheduledCount} done
          </span>
        </div>

        {groupCount > 1 && (
          <div className="row-actions" aria-label={`Reorder ${group.label} routine`}>
            <button
              type="button"
              className="row-icon-btn"
              onClick={() => onMoveRoutine(group.key, prevGroupKey)}
              disabled={reordering || groupIndex === 0 || !prevGroupKey}
              aria-label={`Move ${group.label} routine up`}
              title="Move routine up"
            >
              <ArrowUp size={14} />
            </button>
            <button
              type="button"
              className="row-icon-btn"
              onClick={() => onMoveRoutine(group.key, nextGroupKey)}
              disabled={reordering || groupIndex === groupCount - 1 || !nextGroupKey}
              aria-label={`Move ${group.label} routine down`}
              title="Move routine down"
            >
              <ArrowDown size={14} />
            </button>
          </div>
        )}
      </div>

      <div className="habit-list">
        {group.habits.map((habit, index) => {
          const scheduled = isHabitScheduledOnDate(habit, selectedDate);
          const completed = isHabitCompletedOnDate(logsMap, habit.id, selectedDate);
          const category = habit.category_id ? categoriesById.get(habit.category_id) : null;
          const isPending = pendingHabitId === habit.id;
          const isHistoryOpen = expandedHistoryId === habit.id;

          return (
            <div key={habit.id} className="habit-item-wrap">
              <div className={`habit-row${!scheduled ? ' unscheduled' : ''}`}>
                <button
                  type="button"
                  className={`habit-check-btn${completed ? ' checked' : ''}`}
                  onClick={() => onToggleCompletion(habit.id, !completed)}
                  disabled={isPending}
                  aria-pressed={completed}
                  aria-label={
                    completed
                      ? `Mark "${habit.name}" incomplete for ${selectedDate}`
                      : `Mark "${habit.name}" complete for ${selectedDate}`
                  }
                >
                  {completed && <Check size={14} strokeWidth={2.6} />}
                </button>

                <div className="habit-main">
                  <div className={`habit-name${completed ? ' done' : ''}`}>
                    {habit.name}
                  </div>
                  <div className="habit-meta">
                    <span>{formatRecurrenceLabel(habit)}</span>
                    {!scheduled && <span className="habit-off-tag">Not scheduled</span>}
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
                  </div>
                </div>

                <div className="row-actions">
                  <button
                    type="button"
                    className={`row-icon-btn${isHistoryOpen ? ' active' : ''}`}
                    onClick={() =>
                      setExpandedHistoryId((prev) => (prev === habit.id ? null : habit.id))
                    }
                    aria-expanded={isHistoryOpen}
                    aria-label={`View history for ${habit.name}`}
                    title="Recent completion history"
                  >
                    <History size={14} />
                  </button>
                  <button
                    type="button"
                    className="row-icon-btn"
                    onClick={() => onMoveHabit(habit.id, group.habits[index - 1]?.id)}
                    disabled={reordering || index === 0}
                    aria-label={`Move ${habit.name} up`}
                    title="Move up"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="row-icon-btn"
                    onClick={() => onMoveHabit(habit.id, group.habits[index + 1]?.id)}
                    disabled={reordering || index === group.habits.length - 1}
                    aria-label={`Move ${habit.name} down`}
                    title="Move down"
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    className="row-icon-btn"
                    onClick={() => onEditHabit(habit)}
                    aria-label={`Edit ${habit.name}`}
                    title="Edit"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    className="row-icon-btn"
                    onClick={() => onArchiveHabit(habit)}
                    aria-label={`Archive ${habit.name}`}
                    title="Archive"
                  >
                    <Archive size={14} />
                  </button>
                  <button
                    type="button"
                    className="row-icon-btn danger"
                    onClick={() => onDeleteHabit(habit)}
                    aria-label={`Delete ${habit.name}`}
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {isHistoryOpen && (
                <div className="habit-inline-history" aria-label={`14-day history for ${habit.name}`}>
                  {recentDates.map((dateString) => {
                    const dayScheduled = isHabitScheduledOnDate(habit, dateString);
                    const dayDone = isHabitCompletedOnDate(logsMap, habit.id, dateString);
                    const state = dayDone ? 'done' : dayScheduled ? 'scheduled' : 'off';
                    return (
                      <div key={dateString} className="inline-history-cell">
                        <span
                          className={`history-dot ${state}`}
                          title={`${formatShortDate(dateString)}: ${
                            dayDone ? 'Completed' : dayScheduled ? 'Not completed' : 'Not scheduled'
                          }`}
                        />
                        <span className="inline-history-num tabular-nums">
                          {Number(dateString.slice(8, 10))}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
