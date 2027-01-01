import { Plus } from 'lucide-react';
import { formatTimeLabel, formatWeekdayShort } from '../../lib/dates';

export function PlannerWeekView({
  weekDates,
  todayString,
  selectedDate,
  tasksByDate,
  deadlinesByDate,
  projectDeadlinesByDate,
  weekGoals,
  onSelectDay,
  onAddTask,
  onEditTask,
}) {
  return (
    <div className="planner-week-wrap">
      {weekGoals.length > 0 && (
        <section className="card planner-week-goals" aria-label="Goals this week">
          <div className="planner-goals-label">Goals covering this week</div>
          <div className="planner-goals-chips">
            {weekGoals.map((goal) => (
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

      <div className="planner-week-grid">
        {weekDates.map((dateString) => {
          const dayTasks = tasksByDate.get(dateString) ?? [];
          const dayOpps = deadlinesByDate.get(dateString) ?? [];
          const dayProjects = projectDeadlinesByDate.get(dateString) ?? [];
          const isToday = dateString === todayString;
          const isSelected = dateString === selectedDate;
          const dayNumber = Number(dateString.slice(8, 10));

          return (
            <section
              key={dateString}
              className={`card planner-day-col${isToday ? ' is-today' : ''}${
                isSelected ? ' is-selected' : ''
              }`}
            >
              <div className="planner-col-header">
                <button
                  type="button"
                  className="planner-col-title-btn"
                  onClick={() => onSelectDay(dateString)}
                >
                  <span className="planner-col-wk">{formatWeekdayShort(dateString)}</span>
                  <span className={`planner-col-num tabular-nums${isToday ? ' today' : ''}`}>
                    {dayNumber}
                  </span>
                </button>
                <button
                  type="button"
                  className="row-icon-btn"
                  onClick={() => onAddTask(dateString)}
                  aria-label={`Add task for ${dateString}`}
                  title="Add task"
                >
                  <Plus size={14} />
                </button>
              </div>

              <div className="planner-col-items">
                {dayTasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    className={`planner-chip task-chip priority-border-${task.priority}${
                      task.status === 'done' ? ' done' : ''
                    }${task.is_milestone ? ' milestone' : ''}`}
                    onClick={() => onEditTask(task)}
                  >
                    <span className="planner-chip-title">{task.title}</span>
                    {task.due_time && (
                      <span className="planner-chip-time tabular-nums">
                        {formatTimeLabel(task.due_time)}
                      </span>
                    )}
                  </button>
                ))}

                {dayOpps.map((opp) => (
                  <div key={opp.id} className="planner-chip deadline-chip">
                    <span className="planner-chip-title">{opp.name}</span>
                    <span className="planner-chip-time">Deadline</span>
                  </div>
                ))}

                {dayProjects.map((project) => (
                  <div key={project.id} className="planner-chip project-chip">
                    <span className="planner-chip-title">{project.name}</span>
                    <span className="planner-chip-time">Project due</span>
                  </div>
                ))}

                {dayTasks.length === 0 && dayOpps.length === 0 && dayProjects.length === 0 && (
                  <span className="planner-col-empty">No items</span>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
