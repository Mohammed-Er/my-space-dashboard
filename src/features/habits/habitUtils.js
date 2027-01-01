import { getWeekday, toDateString } from '../../lib/dates.js';

export const WEEKDAY_OPTIONS = [
  { value: 0, short: 'Sun', label: 'Sunday' },
  { value: 1, short: 'Mon', label: 'Monday' },
  { value: 2, short: 'Tue', label: 'Tuesday' },
  { value: 3, short: 'Wed', label: 'Wednesday' },
  { value: 4, short: 'Thu', label: 'Thursday' },
  { value: 5, short: 'Fri', label: 'Friday' },
  { value: 6, short: 'Sat', label: 'Saturday' },
];

export const CATEGORY_COLOR_SWATCHES = [
  '#f36b16',
  '#4f7cac',
  '#6b8e6b',
  '#9c6b50',
  '#7c6e99',
  '#64748b',
];

/**
 * Derives the habit's local YYYY-MM-DD creation date from its timestamptz
 * `created_at` value without UTC shifting.
 */
export function getHabitCreatedDateString(habit) {
  if (!habit?.created_at) return null;
  const parsed = new Date(habit.created_at);
  if (Number.isNaN(parsed.getTime())) return null;
  return toDateString(parsed);
}

/**
 * Returns true if `dateString` is strictly earlier than the habit's local creation date.
 */
export function isDateBeforeHabitCreation(habit, dateString) {
  const createdDate = getHabitCreatedDateString(habit);
  if (!createdDate || !dateString) return false;
  return dateString < createdDate;
}

export function isHabitScheduledOnDate(habit, dateString) {
  if (!habit) return false;
  if (isDateBeforeHabitCreation(habit, dateString)) return false;
  if (habit.recurrence_type === 'daily') return true;
  if (habit.recurrence_type === 'selected_weekdays') {
    const weekday = getWeekday(dateString);
    return Array.isArray(habit.recurrence_days) && habit.recurrence_days.includes(weekday);
  }
  return true;
}

export function formatRecurrenceLabel(habit) {
  if (habit.recurrence_type === 'daily') return 'Daily';
  const days = [...(habit.recurrence_days ?? [])].sort((a, b) => a - b);
  if (days.length === 0) return 'Selected days';
  const labels = days.map((value) => WEEKDAY_OPTIONS[value]?.short ?? String(value));
  if (days.length === 1) return `Weekly · ${labels[0]}`;
  return labels.join(', ');
}

export function getRoutineKey(habit) {
  if (habit.routine_period === 'morning') return 'morning';
  if (habit.routine_period === 'evening') return 'evening';
  const label = (habit.routine_name || 'Custom Routine').trim();
  return `custom:${label.toLowerCase()}`;
}

export function getRoutineLabel(habit) {
  if (habit.routine_period === 'morning') return 'Morning';
  if (habit.routine_period === 'evening') return 'Evening';
  return (habit.routine_name || 'Custom Routine').trim();
}

/**
 * Groups habits by routine while preserving their global sort_order.
 */
export function groupHabitsByRoutine(habits) {
  const sorted = [...habits].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
  );
  const groupsMap = new Map();

  for (const habit of sorted) {
    const key = getRoutineKey(habit);
    if (!groupsMap.has(key)) {
      groupsMap.set(key, {
        key,
        period: habit.routine_period,
        label: getRoutineLabel(habit),
        habits: [],
        minSortOrder: habit.sort_order ?? 0,
      });
    }
    groupsMap.get(key).habits.push(habit);
  }

  return Array.from(groupsMap.values()).sort(
    (a, b) => a.minSortOrder - b.minSortOrder,
  );
}

/**
 * Builds a lookup map `${habit_id}::${log_date}` -> boolean completed.
 */
export function buildLogsMap(logs) {
  const map = new Map();
  for (const log of logs) {
    map.set(`${log.habit_id}::${log.log_date}`, Boolean(log.completed));
  }
  return map;
}

export function isHabitCompletedOnDate(logsMap, habitId, dateString) {
  return logsMap.get(`${habitId}::${dateString}`) === true;
}

/**
 * Returns unified display & scheduling status for a habit on a given local date.
 * Preserves existing completed logs visually even on dates prior to creation.
 */
export function getHabitDayStatus(habit, logsMap, dateString) {
  const beforeCreation = isDateBeforeHabitCreation(habit, dateString);
  const scheduled = isHabitScheduledOnDate(habit, dateString);
  const completed = isHabitCompletedOnDate(logsMap, habit.id, dateString);

  if (completed) {
    return { state: 'done', label: 'Completed', beforeCreation, scheduled, completed };
  }
  if (beforeCreation) {
    return { state: 'off', label: 'Not started', beforeCreation, scheduled, completed };
  }
  if (scheduled) {
    return { state: 'scheduled', label: 'Not completed', beforeCreation, scheduled, completed };
  }
  return { state: 'off', label: 'Not scheduled', beforeCreation, scheduled, completed };
}

/**
 * Computes completion ratio for scheduled habits on a given date.
 * Habits before their local creation date are excluded from total & completed.
 */
export function getDayCompletionStats(habits, logsMap, dateString) {
  const scheduled = habits.filter((habit) => isHabitScheduledOnDate(habit, dateString));
  const completed = scheduled.filter((habit) =>
    isHabitCompletedOnDate(logsMap, habit.id, dateString),
  ).length;
  const total = scheduled.length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { completed, total, percent };
}

/**
 * Swaps two habits inside the global sorted list and returns the new ordered IDs.
 * Using explicit neighbor IDs keeps reordering predictable even when some habits
 * are filtered out in the Scheduled view.
 */
export function swapHabitOrder(allHabits, sourceHabitId, targetHabitId) {
  const groups = groupHabitsByRoutine(allHabits);
  const flat = groups.flatMap((group) => group.habits.map((item) => item.id));
  const sourceIndex = flat.indexOf(sourceHabitId);
  const targetIndex = flat.indexOf(targetHabitId);
  if (sourceIndex === -1 || targetIndex === -1 || sourceIndex === targetIndex) {
    return null;
  }
  [flat[sourceIndex], flat[targetIndex]] = [flat[targetIndex], flat[sourceIndex]];
  return flat;
}

/**
 * Moves an entire routine group relative to another group key,
 * returning the new global ordered list of habit IDs.
 */
export function swapRoutineGroups(allHabits, sourceGroupKey, targetGroupKey) {
  const groups = groupHabitsByRoutine(allHabits);
  const sourceIndex = groups.findIndex((group) => group.key === sourceGroupKey);
  const targetIndex = groups.findIndex((group) => group.key === targetGroupKey);
  if (sourceIndex === -1 || targetIndex === -1 || sourceIndex === targetIndex) {
    return null;
  }
  [groups[sourceIndex], groups[targetIndex]] = [groups[targetIndex], groups[sourceIndex]];
  return groups.flatMap((group) => group.habits.map((item) => item.id));
}
