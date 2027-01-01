import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, formatDateStringLong, getLocalTodayString } from '../../lib/dates';

export function DateStrip({ selectedDate, onDateChange, stats }) {
  const today = getLocalTodayString();
  const isToday = selectedDate === today;

  return (
    <section className="card habits-date-card" aria-label="Selected day progress">
      <div className="habits-date-top">
        <div className="habits-date-nav">
          <button
            type="button"
            className="calendar-nav-btn"
            onClick={() => onDateChange(addDays(selectedDate, -1))}
            aria-label="Previous day"
          >
            <ChevronLeft size={15} strokeWidth={2} />
          </button>

          <input
            type="date"
            className="habits-date-input tabular-nums"
            value={selectedDate}
            onChange={(event) => {
              if (event.target.value) onDateChange(event.target.value);
            }}
            aria-label="Select date"
          />

          <button
            type="button"
            className="calendar-nav-btn"
            onClick={() => onDateChange(addDays(selectedDate, 1))}
            aria-label="Next day"
          >
            <ChevronRight size={15} strokeWidth={2} />
          </button>

          {!isToday && (
            <button
              type="button"
              className="calendar-today-btn"
              onClick={() => onDateChange(today)}
            >
              Today
            </button>
          )}
        </div>

        <div className="habits-date-summary tabular-nums">
          <span className="habits-date-label">{formatDateStringLong(selectedDate)}</span>
          <span className="habits-date-count">
            {stats.completed} / {stats.total} completed ({stats.percent}%)
          </span>
        </div>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={stats.percent}
        aria-label="Daily habit completion"
      >
        <div className="progress-fill" style={{ width: `${stats.percent}%` }} />
      </div>
    </section>
  );
}
