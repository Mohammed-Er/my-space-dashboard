import { getWeekDates, parseDateString, toDateString } from '../../lib/dates.js';

export const PROJECT_STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
];

export const PROJECT_COLOR_SWATCHES = [
  '#f36b16',
  '#4f7cac',
  '#6b8e6b',
  '#9c6b50',
  '#7c6e99',
  '#64748b',
];

export const GOAL_PERIOD_OPTIONS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

export function formatProjectStatusLabel(status) {
  if (status === 'paused') return 'Paused';
  if (status === 'completed') return 'Completed';
  return 'Active';
}

export function isProjectDateRangeValid(startDate, deadline) {
  if (!startDate || !deadline) return true;
  return deadline >= startDate;
}

export function isGoalDateRangeValid(startDate, endDate) {
  if (!startDate || !endDate) return false;
  return endDate >= startDate;
}

/**
 * Computes project progress from distinct active rows in `tasks`
 * (both regular tasks and `is_milestone = true` rows count once each).
 */
export function computeProjectProgress(tasks, projectId) {
  const seen = new Set();
  let total = 0;
  let completed = 0;
  let milestoneCount = 0;
  let milestoneCompleted = 0;
  let taskCount = 0;
  let taskCompleted = 0;

  for (const row of tasks) {
    if (!row || row.project_id !== projectId || row.archived_at) continue;
    if (seen.has(row.id)) continue;
    seen.add(row.id);

    total += 1;
    const isDone = row.status === 'done';
    if (isDone) completed += 1;

    if (row.is_milestone) {
      milestoneCount += 1;
      if (isDone) milestoneCompleted += 1;
    } else {
      taskCount += 1;
      if (isDone) taskCompleted += 1;
    }
  }

  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return {
    total,
    completed,
    percent,
    milestoneCount,
    milestoneCompleted,
    taskCount,
    taskCompleted,
  };
}

/**
 * Returns default inclusive local YYYY-MM-DD start/end dates for a goal period.
 */
export function getDefaultGoalDates(period, baseDateString) {
  if (period === 'daily') {
    return { startDate: baseDateString, endDate: baseDateString };
  }

  if (period === 'weekly') {
    const week = getWeekDates(baseDateString);
    return { startDate: week[0], endDate: week[6] };
  }

  const date = parseDateString(baseDateString);
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return {
    startDate: toDateString(start),
    endDate: toDateString(end),
  };
}

export function partitionGoalsByPeriod(goals) {
  return {
    daily: goals.filter((goal) => goal.period === 'daily'),
    weekly: goals.filter((goal) => goal.period === 'weekly'),
    monthly: goals.filter((goal) => goal.period === 'monthly'),
  };
}
