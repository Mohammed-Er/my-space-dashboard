import { formatShortDate, formatWeekdayShort } from '../../lib/dates';
import { getDayCompletionStats, isHabitCompletedOnDate, isHabitScheduledOnDate } from './habitUtils';

export function HabitHistoryPanel({
  habits,
  logsMap,
  recentDates,
  selectedDate,
  onSelectDate,
}) {
  return (
    <section className="card history-card" aria-label="14-day completion history">
      <div className="card-header">
        <h2 className="card-title">Recent History (Last 14 Days)</h2>
        <span className="empty-state-hint">Click any date to view or update logs</span>
      </div>

      {/* Daily overall completion bars */}
      <div className="history-summary-strip" role="list" aria-label="Daily progress">
        {recentDates.map((dateString) => {
          const stats = getDayCompletionStats(habits, logsMap, dateString);
          const isSelected = dateString === selectedDate;
          return (
            <button
              key={dateString}
              type="button"
              role="listitem"
              className={`history-day-col${isSelected ? ' selected' : ''}`}
              onClick={() => onSelectDate(dateString)}
              title={`${formatShortDate(dateString)}: ${stats.completed}/${stats.total} completed`}
            >
              <span className="history-bar-track" aria-hidden="true">
                <span
                  className="history-bar-fill"
                  style={{ height: `${stats.total === 0 ? 0 : stats.percent}%` }}
                />
              </span>
              <span className="history-day-num tabular-nums">
                {Number(dateString.slice(8, 10))}
              </span>
              <span className="history-day-wk">{formatWeekdayShort(dateString).slice(0, 2)}</span>
            </button>
          );
        })}
      </div>

      {/* Per-habit completion grid */}
      <div className="history-table-wrap">
        <table className="history-table">
          <thead>
            <tr>
              <th scope="col" className="history-name-col">
                Habit
              </th>
              {recentDates.map((dateString) => (
                <th
                  key={dateString}
                  scope="col"
                  className={`history-cell-col${dateString === selectedDate ? ' selected' : ''}`}
                >
                  <button
                    type="button"
                    className="history-head-btn tabular-nums"
                    onClick={() => onSelectDate(dateString)}
                    title={formatShortDate(dateString)}
                  >
                    {Number(dateString.slice(8, 10))}
                  </button>
                </th>
              ))}
              <th scope="col" className="history-rate-col">
                Done
              </th>
            </tr>
          </thead>
          <tbody>
            {habits.map((habit) => {
              let scheduledCount = 0;
              let doneCount = 0;

              return (
                <tr key={habit.id}>
                  <td className="history-name-col">{habit.name}</td>
                  {recentDates.map((dateString) => {
                    const scheduled = isHabitScheduledOnDate(habit, dateString);
                    const completed = isHabitCompletedOnDate(logsMap, habit.id, dateString);
                    if (scheduled) {
                      scheduledCount += 1;
                      if (completed) doneCount += 1;
                    }
                    const statusClass = completed
                      ? 'done'
                      : scheduled
                        ? 'scheduled'
                        : 'off';
                    return (
                      <td
                        key={dateString}
                        className={`history-cell-col${dateString === selectedDate ? ' selected' : ''}`}
                      >
                        <span
                          className={`history-dot ${statusClass}`}
                          title={`${habit.name} · ${formatShortDate(dateString)}: ${
                            completed ? 'Completed' : scheduled ? 'Not completed' : 'Not scheduled'
                          }`}
                          aria-label={`${formatShortDate(dateString)}: ${
                            completed ? 'completed' : scheduled ? 'not completed' : 'not scheduled'
                          }`}
                        />
                      </td>
                    );
                  })}
                  <td className="history-rate-col tabular-nums">
                    {doneCount}/{scheduledCount}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="history-legend">
        <span className="legend-item">
          <span className="history-dot done" aria-hidden="true" /> Completed
        </span>
        <span className="legend-item">
          <span className="history-dot scheduled" aria-hidden="true" /> Scheduled (not done)
        </span>
        <span className="legend-item">
          <span className="history-dot off" aria-hidden="true" /> Not scheduled
        </span>
      </div>
    </section>
  );
}
