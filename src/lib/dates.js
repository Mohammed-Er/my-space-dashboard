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
