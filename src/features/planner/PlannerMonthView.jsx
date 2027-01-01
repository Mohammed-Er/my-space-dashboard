import { getMonthGrid } from '../../lib/dates';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function PlannerMonthView({
  year,
  monthIndex,
  tasksByDate,
  deadlinesByDate,
  projectDeadlinesByDate,
  monthGoals,
  onSelectDay,
  onEditTask,
}) {
  const cells = getMonthGrid(year, monthIndex);

  return (
    <div className="planner-month-wrap">
      {monthGoals.length > 0 && (
        <section className="card planner-week-goals" aria-label="Goals this month">
          <div className="planner-goals-label">Goals covering this month</div>
          <div className="planner-goals-chips">
            {monthGoals.map((goal) => (
              <span
                key={goal.id}
                className={`planner-goal-chip${goal.is_completed ? ' done' : ''}`}
              >
                {goal.title} · {goal.period}
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="card planner-month-card">
        <div className="planner-month-grid">
          {WEEKDAYS.map((day) => (
            <div key={day} className="planner-month-weekday">
              {day}
            </div>
          ))}

          {cells.map((cell) => {
            const dayTasks = tasksByDate.get(cell.dateString) ?? [];
            const dayOpps = deadlinesByDate.get(cell.dateString) ?? [];
            const dayProjects = projectDeadlinesByDate.get(cell.dateString) ?? [];
            const totalItems = dayTasks.length + dayOpps.length + dayProjects.length;
            const visibleTasks = dayTasks.slice(0, 2);
            const overflow = totalItems - visibleTasks.length;

            return (
              <div
                key={cell.dateString}
                className={`planner-month-cell${cell.isCurrentMonth ? '' : ' outside'}${
                  cell.isToday ? ' today' : ''
                }`}
              >
                <button
                  type="button"
                  className="planner-month-day-btn tabular-nums"
                  onClick={() => onSelectDay(cell.dateString)}
                  aria-label={`Open ${cell.dateString}`}
                >
                  <span className={cell.isToday ? 'month-today-pill' : ''}>
                    {cell.dayNumber}
                  </span>
                </button>

                <div className="planner-month-events">
                  {visibleTasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      className={`month-event-pill priority-border-${task.priority}${
                        task.status === 'done' ? ' done' : ''
                      }`}
                      onClick={() => onEditTask(task)}
                      title={task.title}
                    >
                      {task.title}
                    </button>
                  ))}

                  {overflow > 0 && (
                    <button
                      type="button"
                      className="month-event-more"
                      onClick={() => onSelectDay(cell.dateString)}
                    >
                      +{overflow} more
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
