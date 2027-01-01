const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const STATUS_OPTIONS = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
];

export function formatPriorityLabel(priority) {
  if (priority === 'high') return 'High';
  if (priority === 'low') return 'Low';
  return 'Medium';
}

export function formatStatusLabel(status) {
  if (status === 'done') return 'Done';
  if (status === 'in_progress') return 'In progress';
  return 'To do';
}

/**
 * Classifies an active task into one derived bucket based on status and local today.
 */
export function getTaskBucket(task, todayString) {
  if (!task) return 'upcoming';
  if (task.status === 'done') return 'completed';
  if (!task.due_date) return 'no_date';
  if (task.due_date < todayString) return 'overdue';
  if (task.due_date === todayString) return 'today';
  return 'upcoming';
}

export function isTaskOverdue(task, todayString) {
  return Boolean(task && task.status !== 'done' && task.due_date && task.due_date < todayString);
}

/**
 * Orders tasks by due date (earliest first, undated last), then due time,
 * then priority (high -> low), then title.
 */
export function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    const aDone = a.status === 'done' ? 1 : 0;
    const bDone = b.status === 'done' ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;

    if (a.due_date !== b.due_date) {
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return a.due_date.localeCompare(b.due_date);
    }

    if (a.due_time !== b.due_time) {
      if (!a.due_time) return 1;
      if (!b.due_time) return -1;
      return a.due_time.localeCompare(b.due_time);
    }

    const aPrio = PRIORITY_ORDER[a.priority] ?? 1;
    const bPrio = PRIORITY_ORDER[b.priority] ?? 1;
    if (aPrio !== bPrio) return aPrio - bPrio;

    return (a.title || '').localeCompare(b.title || '');
  });
}

export function partitionTasks(tasks, todayString) {
  const buckets = {
    today: [],
    upcoming: [],
    overdue: [],
    completed: [],
    allActive: [],
  };

  for (const task of sortTasks(tasks)) {
    const bucket = getTaskBucket(task, todayString);
    if (bucket === 'completed') {
      buckets.completed.push(task);
    } else {
      buckets.allActive.push(task);
      if (bucket === 'today') buckets.today.push(task);
      else if (bucket === 'upcoming') buckets.upcoming.push(task);
      else if (bucket === 'overdue') buckets.overdue.push(task);
    }
  }

  return buckets;
}

export function groupTasksByDate(tasks) {
  const map = new Map();
  for (const task of sortTasks(tasks)) {
    if (!task.due_date) continue;
    if (!map.has(task.due_date)) {
      map.set(task.due_date, []);
    }
    map.get(task.due_date).push(task);
  }
  return map;
}

export function groupDeadlinesByDate(items, fieldName = 'deadline') {
  const map = new Map();
  for (const item of items) {
    const dateValue = item[fieldName];
    if (!dateValue) continue;
    if (!map.has(dateValue)) {
      map.set(dateValue, []);
    }
    map.get(dateValue).push(item);
  }
  return map;
}

export function getGoalsForDate(goals, dateString) {
  return goals.filter(
    (goal) => goal.start_date <= dateString && goal.end_date >= dateString,
  );
}

export function getGoalsForRange(goals, startDate, endDate) {
  return goals.filter(
    (goal) => goal.start_date <= endDate && goal.end_date >= startDate,
  );
}
