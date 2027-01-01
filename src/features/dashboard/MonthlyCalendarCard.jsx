import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthYear, getMonthGrid } from '../../lib/dates';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function MonthlyCalendarCard({ markedDates = new Set(), onSelectDate }) {
  const now = new Date();
  const [view, setView] = useState({
    year: now.getFullYear(),
    month: now.getMonth(),
  });

  const isViewingCurrentMonth =
    view.year === now.getFullYear() && view.month === now.getMonth();

  const cells = getMonthGrid(view.year, view.month);
  const monthLabel = formatMonthYear(view.year, view.month);

  const goToPreviousMonth = () => {
    setView((prev) =>
      prev.month === 0 ? { year: prev.year - 1, month: 11 } : { year: prev.year, month: prev.month - 1 },
    );
  };

  const goToNextMonth = () => {
    setView((prev) =>
      prev.month === 11 ? { year: prev.year + 1, month: 0 } : { year: prev.year, month: prev.month + 1 },
    );
  };

  const goToToday = () => {
    const today = new Date();
    setView({ year: today.getFullYear(), month: today.getMonth() });
  };

  return (
    <section className="card span-4 calendar-card" aria-label="Monthly calendar">
      <div className="calendar-header">
        <h2 className="card-title">{monthLabel}</h2>
        <div className="calendar-controls">
          {!isViewingCurrentMonth && (
            <button type="button" className="calendar-today-btn" onClick={goToToday}>
              Today
            </button>
          )}
          <button type="button" className="calendar-nav-btn" onClick={goToPreviousMonth} aria-label="Previous month">
            <ChevronLeft size={15} strokeWidth={2} />
          </button>
          <button type="button" className="calendar-nav-btn" onClick={goToNextMonth} aria-label="Next month">
            <ChevronRight size={15} strokeWidth={2} />
          </button>
        </div>
      </div>

      <div className="calendar-grid" role="grid" aria-label={monthLabel}>
        {WEEKDAYS.map((day) => (
          <div key={day} className="calendar-weekday" role="columnheader">
            {day.slice(0, 2)}
          </div>
        ))}
        {cells.map((cell) => {
          const hasMarker = markedDates.has(cell.dateString);
          return (
            <button
              key={cell.dateString}
              type="button"
              role="gridcell"
              onClick={() => onSelectDate && onSelectDate(cell.dateString)}
              aria-label={`${cell.dateString}${hasMarker ? ' (has items)' : ''}`}
              aria-current={cell.isToday ? 'date' : undefined}
              className={[
                'calendar-day calendar-day-btn tabular-nums',
                cell.isCurrentMonth ? '' : 'outside',
                cell.isToday ? 'today' : '',
                hasMarker ? 'has-marker' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <span>{cell.dayNumber}</span>
              {hasMarker && <span className="calendar-marker-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </section>
  );
}
