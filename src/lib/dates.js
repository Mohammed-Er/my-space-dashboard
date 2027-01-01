function pad(value) {
  return String(value).padStart(2, '0');
}

export function toDateString(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getLocalTodayString() {
  return toDateString(new Date());
}

/**
 * Parses a YYYY-MM-DD string into a local Date at midnight (no UTC shift).
 */
export function parseDateString(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(dateString, delta) {
  const date = parseDateString(dateString);
  date.setDate(date.getDate() + delta);
  return toDateString(date);
}

/**
 * Returns 0 (Sun) through 6 (Sat) in the user's local timezone.
 */
export function getWeekday(dateString) {
  return parseDateString(dateString).getDay();
}

export function getRecentDateStrings(endDateString, count = 14) {
  const dates = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    dates.push(addDays(endDateString, -i));
  }
  return dates;
}

/**
 * Returns the 7 local YYYY-MM-DD strings (Sunday through Saturday)
 * for the week containing `dateString`.
 */
export function getWeekDates(dateString) {
  const weekday = getWeekday(dateString);
  const start = addDays(dateString, -weekday);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

export function formatWeekRange(weekDates) {
  if (!weekDates || weekDates.length === 0) return '';
  const start = parseDateString(weekDates[0]);
  const end = parseDateString(weekDates[weekDates.length - 1]);
  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  const sameYear = start.getFullYear() === end.getFullYear();

  if (sameMonth) {
    const monthYear = start.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    return `${monthYear} · ${start.getDate()}–${end.getDate()}`;
  }
  if (sameYear) {
    const startLabel = start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const endLabel = end.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    return `${startLabel} – ${endLabel}`;
  }
  const startLabel = start.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const endLabel = end.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  return `${startLabel} – ${endLabel}`;
}

/**
 * Formats an HH:MM(:SS) SQL TIME value to a compact local-style label (e.g., 14:30 -> 2:30 PM).
 */
export function formatTimeLabel(timeString) {
  if (!timeString) return '';
  const [hoursStr, minutesStr] = timeString.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return timeString;
  const date = new Date(2000, 0, 1, hours, minutes);
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/**
 * Normalizes a SQL TIME value (HH:MM:SS) for an HTML <input type="time"> (HH:MM).
 */
export function toTimeInputValue(timeString) {
  if (!timeString) return '';
  return timeString.slice(0, 5);
}

export function formatReadableDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatDateStringLong(dateString) {
  return formatReadableDate(parseDateString(dateString));
}

export function formatShortDate(dateString) {
  return parseDateString(dateString).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function formatWeekdayShort(dateString) {
  return parseDateString(dateString).toLocaleDateString(undefined, {
    weekday: 'short',
  });
}

export function formatMonthYear(year, monthIndex) {
  return new Date(year, monthIndex, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Builds a Sunday-first local calendar grid (5 or 6 rows) for the given month.
 */
export function getMonthGrid(year, monthIndex) {
  const todayString = getLocalTodayString();
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstOfMonth.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

  const cells = [];
  for (let i = 0; i < totalCells; i += 1) {
    const cellDate = new Date(year, monthIndex, 1 - startWeekday + i);
    const dateString = toDateString(cellDate);
    cells.push({
      dateString,
      dayNumber: cellDate.getDate(),
      isCurrentMonth: cellDate.getMonth() === monthIndex,
      isToday: dateString === todayString,
    });
  }
  return cells;
}
